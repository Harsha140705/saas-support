"""Webhook dispatcher — sends signed HTTP POST to registered endpoints."""
from __future__ import annotations

import json
import logging
import time
from datetime import datetime
from typing import Any, Dict

import httpx

from app.core.security import create_hmac_signature

logger = logging.getLogger(__name__)


async def dispatch_webhook(
    webhook_id: str,
    event: str,
    payload: Dict[str, Any],
    tenant_id: str,
    attempt: int = 1,
) -> None:
    """
    Dispatch a single webhook and record the delivery in WebhookDelivery.
    Called from admin retry endpoint and could be queued via APScheduler.
    """
    from beanie import PydanticObjectId
    from app.models.webhook import WebhookEndpoint, WebhookDelivery

    webhook = await WebhookEndpoint.get(webhook_id)
    if not webhook or not webhook.is_active:
        return
    if event not in webhook.events and "*" not in webhook.events:
        return

    body = json.dumps({"event": event, "payload": payload, "tenant_id": tenant_id, "timestamp": datetime.utcnow().isoformat()})
    signature = create_hmac_signature(body, webhook.secret)

    headers = {
        "Content-Type": "application/json",
        "X-Webhook-Event": event,
        "X-Webhook-Signature": f"sha256={signature}",
        "X-Webhook-Attempt": str(attempt),
    }

    start = time.monotonic()
    delivery = WebhookDelivery(
        webhook_id=webhook.id,
        tenant_id=PydanticObjectId(tenant_id),
        event=event,
        payload=payload,
        attempt=attempt,
        delivered_at=datetime.utcnow(),
    )

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(webhook.url, content=body, headers=headers)
        duration_ms = int((time.monotonic() - start) * 1000)

        delivery.response_status = response.status_code
        delivery.response_body = response.text[:1000]
        delivery.success = 200 <= response.status_code < 300
        delivery.duration_ms = duration_ms

        webhook.last_delivered_at = datetime.utcnow()
        webhook.last_delivery_status = response.status_code
        if delivery.success:
            webhook.failure_count = 0
        else:
            webhook.failure_count += 1
        await webhook.save()

    except Exception as exc:
        duration_ms = int((time.monotonic() - start) * 1000)
        delivery.success = False
        delivery.error_message = str(exc)[:500]
        delivery.duration_ms = duration_ms
        webhook.failure_count += 1
        await webhook.save()
        logger.warning("Webhook delivery failed for %s: %s", webhook.url, exc)

    await delivery.insert()
