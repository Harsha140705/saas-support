"""
Webhook dispatcher — signed HTTP POST delivery with ARQ-backed retry.

Public API
----------
enqueue_webhook(...)   Push to ARQ queue (non-blocking, retried automatically).
dispatch_webhook(...)  Direct synchronous dispatch — used for test pings / admin UI.

Internal
--------
_execute_dispatch(...) Core HTTP delivery; returns True on 2xx, False on failure.
                       Records a WebhookDelivery document regardless of outcome.
"""
from __future__ import annotations

import json
import logging
import time
from datetime import datetime
from typing import Any, Dict

import httpx

from app.core.security import create_hmac_signature

logger = logging.getLogger(__name__)


async def _execute_dispatch(
    webhook_id: str,
    event: str,
    payload: Dict[str, Any],
    tenant_id: str,
    attempt: int = 1,
) -> bool:
    """
    Core HTTP webhook delivery.

    Returns:
        True  — delivery was successful (2xx response).
        False — any network error or non-2xx response (caller decides on retry).

    A WebhookDelivery document is written to MongoDB regardless of outcome so
    the admin UI always has a complete delivery log.
    """
    from beanie import PydanticObjectId
    from app.models.webhook import WebhookEndpoint, WebhookDelivery

    webhook = await WebhookEndpoint.get(webhook_id)
    if not webhook:
        logger.debug("Webhook %s not found — skipping", webhook_id)
        return True  # not a retryable failure
    if not webhook.is_active:
        logger.debug("Webhook %s is inactive — skipping", webhook_id)
        return True  # inactive endpoints are not failures

    if event not in webhook.events and "*" not in webhook.events:
        return True  # event not subscribed — not a failure

    body = json.dumps({
        "event": event,
        "payload": payload,
        "tenant_id": tenant_id,
        "timestamp": datetime.utcnow().isoformat(),
    })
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

    success = False
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(webhook.url, content=body, headers=headers)

        duration_ms = int((time.monotonic() - start) * 1000)
        delivery.response_status = response.status_code
        delivery.response_body = response.text[:1000]
        delivery.success = 200 <= response.status_code < 300
        delivery.duration_ms = duration_ms
        success = delivery.success

        webhook.last_delivered_at = datetime.utcnow()
        webhook.last_delivery_status = response.status_code
        if success:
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
        logger.warning("Webhook %s delivery failed (attempt %d): %s", webhook_id, attempt, exc)

    await delivery.insert()
    return success


async def enqueue_webhook(
    webhook_id: str,
    event: str,
    payload: Dict[str, Any],
    tenant_id: str,
) -> None:
    """
    Push a webhook delivery job onto the ARQ queue (non-blocking).

    Falls back to direct inline dispatch if the ARQ pool is not available
    (e.g. Redis not running in dev, or ARQ not yet started).
    """
    from app.core.arq import get_arq_pool
    pool = get_arq_pool()
    if pool is not None:
        await pool.enqueue_job(
            "dispatch_webhook_task",
            webhook_id,
            event,
            payload,
            tenant_id,
        )
        logger.debug("Enqueued webhook %s for event=%s", webhook_id, event)
    else:
        # Graceful degradation: run inline (synchronous, no retry)
        logger.warning(
            "ARQ pool not available — dispatching webhook %s inline (no retry)",
            webhook_id,
        )
        await _execute_dispatch(webhook_id, event, payload, tenant_id, attempt=1)


async def dispatch_webhook(
    webhook_id: str,
    event: str,
    payload: Dict[str, Any],
    tenant_id: str,
    attempt: int = 1,
) -> None:
    """
    Direct (immediate) webhook dispatch — used by the admin test-ping endpoint.

    Does NOT go through ARQ; the result is immediate so the UI can display it.
    For retries, use enqueue_webhook() instead.
    """
    await _execute_dispatch(webhook_id, event, payload, tenant_id, attempt)
