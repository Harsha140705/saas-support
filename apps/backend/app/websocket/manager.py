"""
WebSocket connection manager — per-tenant pub/sub.
Supports broadcasting to all tenant connections or targeting a specific user.
"""
from __future__ import annotations

import asyncio
import json
import logging
from collections import defaultdict
from datetime import datetime
from typing import Dict, Optional, Set

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class WebSocketManager:
    """
    Manages active WebSocket connections, grouped by tenant_id.
    Also maintains a user_id → websocket index for direct messaging.
    """

    def __init__(self) -> None:
        # tenant_id → set of (user_id, WebSocket)
        self._tenant_connections: Dict[str, Set[tuple]] = defaultdict(set)
        # user_id → WebSocket
        self._user_connections: Dict[str, WebSocket] = {}
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket, tenant_id: str, user_id: str) -> None:
        await websocket.accept()
        async with self._lock:
            self._tenant_connections[tenant_id].add((user_id, websocket))
            self._user_connections[user_id] = websocket
        logger.debug("WS connect: user=%s tenant=%s (total=%d)", user_id, tenant_id, self.connection_count(tenant_id))

    async def disconnect(self, websocket: WebSocket, tenant_id: str, user_id: str) -> None:
        async with self._lock:
            self._tenant_connections[tenant_id].discard((user_id, websocket))
            if self._user_connections.get(user_id) is websocket:
                del self._user_connections[user_id]
            if not self._tenant_connections[tenant_id]:
                del self._tenant_connections[tenant_id]
        logger.debug("WS disconnect: user=%s tenant=%s", user_id, tenant_id)

    def connection_count(self, tenant_id: str) -> int:
        return len(self._tenant_connections.get(tenant_id, set()))

    def _build_message(self, event: str, payload: object) -> str:
        return json.dumps({
            "event": event,
            "payload": payload,
            "timestamp": datetime.utcnow().isoformat(),
        })

    async def broadcast_to_tenant(self, tenant_id: str, event: str, payload: object) -> None:
        """Send a message to all connected sockets in a tenant."""
        message = self._build_message(event, payload)
        connections = list(self._tenant_connections.get(tenant_id, set()))

        dead: list = []
        for user_id, ws in connections:
            try:
                await ws.send_text(message)
            except Exception:
                dead.append((user_id, ws))

        # Clean up dead connections
        if dead:
            async with self._lock:
                for item in dead:
                    self._tenant_connections[tenant_id].discard(item)

    async def send_to_user(self, user_id: str, event: str, payload: object) -> None:
        """Send a direct message to a specific user's WebSocket."""
        ws = self._user_connections.get(user_id)
        if not ws:
            return
        try:
            message = self._build_message(event, payload)
            await ws.send_text(message)
        except Exception:
            # Remove dead connection
            async with self._lock:
                self._user_connections.pop(user_id, None)

    async def send_heartbeat(self, websocket: WebSocket) -> None:
        """Send a pong heartbeat response."""
        await websocket.send_text(json.dumps({"event": "pong", "timestamp": datetime.utcnow().isoformat()}))


ws_manager = WebSocketManager()
