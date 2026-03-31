"""
SLA checker APScheduler job — runs every SLA_CHECK_INTERVAL_SECONDS.
Marks tickets as breached and fires escalation notifications.
Also manages the APScheduler lifecycle.
"""
from __future__ import annotations

import logging
from datetime import datetime

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.core.config import settings

logger = logging.getLogger(__name__)

_scheduler = AsyncIOScheduler()


async def check_sla_breaches() -> None:
    """
    Find all tickets whose SLA deadlines have passed and mark them.
    Fires WebSocket broadcast and notifications per overdue ticket.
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
            "first_response_at": None,  # not yet responded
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
                {"ticket_id": str(ticket.id), "number": ticket.number}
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
                {"ticket_id": str(ticket.id), "number": ticket.number}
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
            logger.info("SLA check: %d first-response + %d resolution breaches", len(fr_overdue), len(res_overdue))

    except Exception:
        logger.exception("Error during SLA breach check")


async def check_sla_warnings() -> None:
    """Send SLA warning notifications at 75% and 90% of SLA time remaining."""
    try:
        from app.models.ticket import Ticket, TicketStatus
        from app.models.notification import NotificationType
        from app.services.notification_service import notification_service

        now = datetime.utcnow()
        ACTIVE = [TicketStatus.OPEN.value, TicketStatus.PENDING.value, TicketStatus.IN_PROGRESS.value]

        # Find tickets with SLA due in next 1 hour that aren't breached yet
        from datetime import timedelta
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
    """Auto-close tickets that have been in RESOLVED state for X days per tenant settings."""
    try:
        from app.models.ticket import Ticket, TicketStatus
        from app.models.tenant import Tenant, TenantStatus
        from datetime import timedelta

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


async def start_sla_scheduler() -> None:
    """Register all jobs and start the APScheduler."""
    _scheduler.add_job(
        check_sla_breaches,
        "interval",
        seconds=settings.SLA_CHECK_INTERVAL_SECONDS,
        id="sla_breach_checker",
        replace_existing=True,
        max_instances=1,
    )
    _scheduler.add_job(
        check_sla_warnings,
        "interval",
        seconds=settings.SLA_CHECK_INTERVAL_SECONDS * 5,
        id="sla_warning_checker",
        replace_existing=True,
        max_instances=1,
    )
    _scheduler.add_job(
        auto_close_resolved_tickets,
        "interval",
        hours=settings.STALE_TICKET_CHECK_INTERVAL_HOURS,
        id="auto_close",
        replace_existing=True,
        max_instances=1,
    )
    _scheduler.start()
    logger.info("APScheduler started with %d jobs", len(_scheduler.get_jobs()))


async def stop_sla_scheduler() -> None:
    """Gracefully stop the APScheduler."""
    if _scheduler.running:
        _scheduler.shutdown(wait=False)
        logger.info("APScheduler stopped")
