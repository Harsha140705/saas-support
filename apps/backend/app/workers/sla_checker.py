"""
SLA checker — APScheduler periodic triggers + core check logic.

Architecture
------------
APScheduler (in-process, Uvicorn event loop) fires every N seconds and
*enqueues* ARQ tasks.  The actual DB work happens inside the ARQ worker
process (restart-safe, deduplication-safe across replicas).

If the ARQ pool is not available (Redis down, dev without worker) the
functions fall back to running inline — behaviour identical to the old
APScheduler-only design.

Public functions (called directly by arq_worker.py task functions):
    check_sla_breaches()
    check_sla_warnings()
    auto_close_resolved_tickets()

Scheduler lifecycle:
    start_sla_scheduler()
    stop_sla_scheduler()
"""
from __future__ import annotations

import logging
from datetime import datetime

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.core.config import settings

logger = logging.getLogger(__name__)

_scheduler = AsyncIOScheduler()


# ─── Core logic (called by ARQ tasks or inline as fallback) ──────────────────

async def check_sla_breaches() -> None:
    """
    Find all tickets whose SLA deadlines have passed and mark them breached.
    Fires WebSocket broadcast and in-app notification per overdue ticket.
    """
    try:
        from app.models.ticket import Ticket, TicketStatus
        from app.models.notification import NotificationType
        from app.services.notification_service import notification_service
        from app.websocket.manager import ws_manager

        now = datetime.utcnow()
        ACTIVE_STATUSES = [
            TicketStatus.OPEN.value,
            TicketStatus.PENDING.value,
            TicketStatus.IN_PROGRESS.value,
            TicketStatus.ON_HOLD.value,
            TicketStatus.REOPENED.value,
        ]

        # ── First response breaches ──────────────────────────────────────────
        fr_overdue = await Ticket.find({
            "sla.is_first_response_breached": False,
            "first_response_at": None,
            "status": {"$in": ACTIVE_STATUSES},
            "sla.first_response_due_at": {"$lt": now.isoformat()},
        }).to_list()

        for ticket in fr_overdue:
            ticket.sla["is_first_response_breached"] = True
            ticket.sla["first_response_breached_at"] = now.isoformat()
            ticket.updated_at = now
            await ticket.save()

            await ws_manager.broadcast_to_tenant(
                str(ticket.tenant_id), "sla.first_response_breached",
                {"ticket_id": str(ticket.id), "number": ticket.number},
            )
            if ticket.assignee_id:
                await notification_service.create_notification(
                    tenant_id=str(ticket.tenant_id),
                    user_id=str(ticket.assignee_id),
                    n_type=NotificationType.SLA_BREACH,
                    title=f"SLA Breach — Ticket #{ticket.number}",
                    message=f"First response SLA breached: {ticket.subject}",
                    ticket=ticket,
                )

        # ── Resolution breaches ──────────────────────────────────────────────
        res_overdue = await Ticket.find({
            "sla.is_resolution_breached": False,
            "status": {"$in": ACTIVE_STATUSES},
            "sla.resolution_due_at": {"$lt": now.isoformat()},
        }).to_list()

        for ticket in res_overdue:
            ticket.sla["is_resolution_breached"] = True
            ticket.sla["resolution_breached_at"] = now.isoformat()
            ticket.updated_at = now
            await ticket.save()

            await ws_manager.broadcast_to_tenant(
                str(ticket.tenant_id), "sla.resolution_breached",
                {"ticket_id": str(ticket.id), "number": ticket.number},
            )
            if ticket.assignee_id:
                await notification_service.create_notification(
                    tenant_id=str(ticket.tenant_id),
                    user_id=str(ticket.assignee_id),
                    n_type=NotificationType.SLA_BREACH,
                    title=f"SLA Resolution Breach — Ticket #{ticket.number}",
                    message=ticket.subject,
                    ticket=ticket,
                )

        if fr_overdue or res_overdue:
            logger.info(
                "SLA check: %d first-response + %d resolution breaches",
                len(fr_overdue), len(res_overdue),
            )

    except Exception:
        logger.exception("Error during SLA breach check")


async def check_sla_warnings() -> None:
    """Send SLA warning notifications for tickets due within 1 hour."""
    try:
        from datetime import timedelta
        from app.models.ticket import Ticket, TicketStatus
        from app.models.notification import NotificationType
        from app.services.notification_service import notification_service

        now = datetime.utcnow()
        ACTIVE = [TicketStatus.OPEN.value, TicketStatus.PENDING.value, TicketStatus.IN_PROGRESS.value]

        almost_due = await Ticket.find({
            "sla.is_resolution_breached": False,
            "status": {"$in": ACTIVE},
            "sla.resolution_due_at": {
                "$gte": now.isoformat(),
                "$lte": (now + timedelta(hours=1)).isoformat(),
            },
        }).to_list()

        for ticket in almost_due:
            if ticket.assignee_id:
                await notification_service.create_notification(
                    tenant_id=str(ticket.tenant_id),
                    user_id=str(ticket.assignee_id),
                    n_type=NotificationType.SLA_WARNING,
                    title=f"SLA Warning — Ticket #{ticket.number}",
                    message=f"Resolution due in < 1 hour: {ticket.subject}",
                    ticket=ticket,
                )

    except Exception:
        logger.exception("Error during SLA warning check")


async def auto_close_resolved_tickets() -> None:
    """Auto-close tickets that have been RESOLVED for longer than the tenant's threshold."""
    try:
        from datetime import timedelta
        from app.models.ticket import Ticket, TicketStatus
        from app.models.tenant import Tenant, TenantStatus

        tenants = await Tenant.find({"status": TenantStatus.ACTIVE.value}).to_list()
        for tenant in tenants:
            auto_close_days = tenant.settings.get("auto_close_after_days", 7)
            if not auto_close_days:
                continue

            cutoff = datetime.utcnow() - timedelta(days=auto_close_days)
            tickets = await Ticket.find({
                "tenant_id": tenant.id,
                "status": TicketStatus.RESOLVED.value,
                "resolved_at": {"$lte": cutoff.isoformat()},
            }).to_list()

            for ticket in tickets:
                ticket.status = TicketStatus.CLOSED
                ticket.closed_at = datetime.utcnow()
                ticket.updated_at = datetime.utcnow()
                await ticket.save()

            if tickets:
                logger.info("Auto-closed %d tickets for tenant %s", len(tickets), tenant.slug)

    except Exception:
        logger.exception("Error during auto-close job")


# ─── APScheduler trigger helpers ─────────────────────────────────────────────
# These are what APScheduler actually calls. They enqueue an ARQ job if the
# pool is available, otherwise fall back to running the logic inline.

async def _trigger(task_name: str, fallback) -> None:  # type: ignore[type-arg]
    """Enqueue an ARQ task, falling back to inline execution if Redis is down."""
    from app.core.arq import get_arq_pool
    pool = get_arq_pool()
    if pool is not None:
        try:
            await pool.enqueue_job(task_name)
            return
        except Exception as exc:
            logger.warning("ARQ enqueue failed for %s (%s) — running inline", task_name, exc)
    await fallback()


async def _trigger_sla_breaches() -> None:
    await _trigger("check_sla_breaches_task", check_sla_breaches)


async def _trigger_sla_warnings() -> None:
    await _trigger("check_sla_warnings_task", check_sla_warnings)


async def _trigger_auto_close() -> None:
    await _trigger("auto_close_tickets_task", auto_close_resolved_tickets)


# ─── Scheduler lifecycle ─────────────────────────────────────────────────────

async def start_sla_scheduler() -> None:
    """Register APScheduler jobs and start the scheduler."""
    _scheduler.add_job(
        _trigger_sla_breaches,
        "interval",
        seconds=settings.SLA_CHECK_INTERVAL_SECONDS,
        id="sla_breach_trigger",
        replace_existing=True,
        max_instances=1,
    )
    _scheduler.add_job(
        _trigger_sla_warnings,
        "interval",
        seconds=settings.SLA_CHECK_INTERVAL_SECONDS * 5,
        id="sla_warning_trigger",
        replace_existing=True,
        max_instances=1,
    )
    _scheduler.add_job(
        _trigger_auto_close,
        "interval",
        hours=settings.STALE_TICKET_CHECK_INTERVAL_HOURS,
        id="auto_close_trigger",
        replace_existing=True,
        max_instances=1,
    )
    _scheduler.start()
    logger.info(
        "APScheduler started with %d trigger jobs (ARQ offload enabled)",
        len(_scheduler.get_jobs()),
    )


async def stop_sla_scheduler() -> None:
    """Gracefully stop APScheduler."""
    if _scheduler.running:
        _scheduler.shutdown(wait=False)
        logger.info("APScheduler stopped")
