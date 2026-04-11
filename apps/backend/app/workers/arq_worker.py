"""
ARQ worker — persistent Redis-backed task queue.

Start the worker process with:
    arq app.workers.arq_worker.WorkerSettings

Tasks registered:
    dispatch_webhook_task   — signed HTTP delivery with exponential-backoff retry
    check_sla_breaches_task — SLA breach detection (triggered by APScheduler)
    check_sla_warnings_task — near-breach warnings (triggered by APScheduler)
    auto_close_tickets_task — auto-close resolved tickets (triggered by APScheduler)
"""
from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any, Dict

from app.core.config import settings

logger = logging.getLogger(__name__)

# Exponential backoff delays (seconds) for retry attempts 2 → 5
_WEBHOOK_RETRY_DELAYS = [60, 300, 1800, 7200]


# ─── Lifecycle hooks ─────────────────────────────────────────────────────────

async def startup(ctx: Dict[str, Any]) -> None:
    """Initialise DB connection inside the ARQ worker process."""
    from app.db.init import init_database
    await init_database()
    logger.info("ARQ worker ready — DB connected")


async def shutdown(ctx: Dict[str, Any]) -> None:
    logger.info("ARQ worker shutting down")


# ─── Task: Webhook Dispatch ──────────────────────────────────────────────────

async def dispatch_webhook_task(
    ctx: Dict[str, Any],
    webhook_id: str,
    event: str,
    payload: Dict[str, Any],
    tenant_id: str,
) -> None:
    """
    Deliver a webhook with automatic exponential-backoff retry.

    ARQ tracks the attempt number in ctx['job_try'] (starts at 1).
    On failure we raise arq.Retry with an increasing defer so the job
    is re-queued at the right time without blocking any HTTP handler.

    Retry schedule:
        attempt 1 → immediate
        attempt 2 → 60 s
        attempt 3 → 5 min
        attempt 4 → 30 min
        attempt 5 → 2 h  → then permanently marked failed
    """
    from arq import Retry

    attempt: int = ctx.get("job_try", 1)

    from app.workers.webhook_dispatcher import _execute_dispatch
    success = await _execute_dispatch(webhook_id, event, payload, tenant_id, attempt)

    if not success:
        if attempt < settings.WEBHOOK_MAX_RETRIES:
            delay = _WEBHOOK_RETRY_DELAYS[min(attempt - 1, len(_WEBHOOK_RETRY_DELAYS) - 1)]
            logger.info(
                "Webhook %s attempt %d/%d failed — retrying in %ds",
                webhook_id, attempt, settings.WEBHOOK_MAX_RETRIES, delay,
            )
            raise Retry(defer=timedelta(seconds=delay))
        else:
            logger.error(
                "Webhook %s permanently failed after %d attempts",
                webhook_id, attempt,
            )
            await _auto_disable_if_threshold(webhook_id)


async def _auto_disable_if_threshold(webhook_id: str) -> None:
    """Disable the webhook endpoint if it has hit the failure threshold."""
    try:
        from app.models.webhook import WebhookEndpoint
        wh = await WebhookEndpoint.get(webhook_id)
        if wh and wh.failure_count >= settings.WEBHOOK_AUTO_DISABLE_THRESHOLD:
            wh.is_active = False
            await wh.save()
            logger.warning(
                "Webhook endpoint %s auto-disabled (failure_count=%d)",
                webhook_id, wh.failure_count,
            )
    except Exception:
        logger.exception("Error auto-disabling webhook %s", webhook_id)


# ─── Task: SLA Checks ────────────────────────────────────────────────────────

async def check_sla_breaches_task(ctx: Dict[str, Any]) -> None:
    """Run SLA breach detection. Enqueued by APScheduler every N seconds."""
    from app.workers.sla_checker import check_sla_breaches
    await check_sla_breaches()


async def check_sla_warnings_task(ctx: Dict[str, Any]) -> None:
    """Run SLA warning notifications. Enqueued by APScheduler."""
    from app.workers.sla_checker import check_sla_warnings
    await check_sla_warnings()


async def auto_close_tickets_task(ctx: Dict[str, Any]) -> None:
    """Auto-close long-resolved tickets. Enqueued by APScheduler."""
    from app.workers.sla_checker import auto_close_resolved_tickets
    await auto_close_resolved_tickets()


# ─── Worker Settings ─────────────────────────────────────────────────────────

class WorkerSettings:
    """
    ARQ WorkerSettings consumed by the `arq` CLI.

    Run with:
        arq app.workers.arq_worker.WorkerSettings
    """

    functions = [
        dispatch_webhook_task,
        check_sla_breaches_task,
        check_sla_warnings_task,
        auto_close_tickets_task,
    ]

    on_startup = startup
    on_shutdown = shutdown

    # Concurrency / timeouts
    max_jobs = 50       # max concurrent jobs in this worker
    job_timeout = 60    # seconds before a job is considered hung
    keep_result = 3600  # keep job result in Redis for 1 hour (useful for debugging)

    # Webhook task: up to WEBHOOK_MAX_RETRIES tries total
    # (ARQ counts retries via job_try; we raise Retry explicitly per attempt)
    max_tries = settings.WEBHOOK_MAX_RETRIES

    @classmethod
    def _get_redis_settings(cls):  # type: ignore[return]
        """Lazy-load RedisSettings so the import only happens when the worker starts."""
        from arq.connections import RedisSettings
        return RedisSettings.from_dsn(settings.REDIS_URL)

    # ARQ looks for a `redis_settings` attribute — assign lazily
    @property  # type: ignore[misc]
    def redis_settings(self):  # type: ignore[return]
        return self._get_redis_settings()
