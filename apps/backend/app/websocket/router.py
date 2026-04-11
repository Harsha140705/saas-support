"""WebSocket router — JWT-authenticated, per-tenant connection."""
from __future__ import annotations

import json
import logging

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect, status

from app.core.security import decode_token
from app.models.user import User, UserStatus
from app.websocket.manager import ws_manager

ws_router = APIRouter()
logger = logging.getLogger(__name__)


@ws_router.websocket("/connect")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str = Query(...),
    tenant_id: str = Query(alias="tenant_id"),
) -> None:
    """
    WebSocket endpoint: ws://api/ws/connect?token=<JWT>&tenant_id=<id>
    Authenticates the JWT, verifies tenant membership, then enters the read loop.
    """
    # ── Auth ─────────────────────────────────────────────────────────────────
    try:
        payload = decode_token(token)
        if payload.get("type") != "access":
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Invalid token type")
            return
        if str(payload.get("tenant_id")) != tenant_id:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Tenant mismatch")
            return
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Invalid token")
        return

    user_id = payload["sub"]
    user = await User.get(user_id)
    if not user or user.status != UserStatus.ACTIVE:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="User inactive")
        return

    # ── Connect ───────────────────────────────────────────────────────────────
    await ws_manager.connect(websocket, tenant_id, user_id)

    # Mark user online
    user.is_online = True
    await user.save()

    # Send welcome message with current connection count
    await websocket.send_json({
        "event": "connected",
        "payload": {
            "user_id": user_id,
            "tenant_id": tenant_id,
            "connections": ws_manager.connection_count(tenant_id),
        },
    })

    try:
        while True:
            # ── Read loop ─────────────────────────────────────────────────────
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                event = msg.get("event", "")

                if event == "ping":
                    await ws_manager.send_heartbeat(websocket)

                elif event == "subscribe":
                    # Client subscribes to entity-scoped events (future use)
                    pass

                elif event == "presence":
                    # Broadcast presence update to tenant
                    await ws_manager.broadcast_to_tenant(
                        tenant_id,
                        "user.presence",
                        {"user_id": user_id, "status": "online"},
                    )

            except (json.JSONDecodeError, KeyError):
                pass

    except WebSocketDisconnect:
        pass
    except Exception:
        logger.exception("WebSocket error for user=%s", user_id)
    finally:
        await ws_manager.disconnect(websocket, tenant_id, user_id)
        # Mark user offline
        user.is_online = False
        from datetime import datetime
        user.last_seen_at = datetime.utcnow()
        await user.save()
