"""
Ticket service — core business logic for ticket CRUD, SLA application,
event logging, notification dispatch, and WebSocket broadcasting.
"""
from __future__ import annotations

import re
from datetime import datetime, timedelta
from typing import Optional

import bleach
from beanie import PydanticObjectId

from app.models.ticket import Ticket, TicketStatus, TicketPriority
from app.models.comment import Comment
from app.models.ticket_event import TicketEvent, EventType
from app.models.sla_policy import SlaPolicy
from app.models.user import User
from app.models.tenant import Tenant

ALLOWED_TAGS = [
    "p", "br", "b", "i", "u", "a", "ul", "ol", "li",
    "code", "pre", "h1", "h2", "h3", "blockquote", "strong", "em",
]

VALID_TRANSITIONS = {
    TicketStatus.OPEN: [TicketStatus.IN_PROGRESS, TicketStatus.PENDING, TicketStatus.ON_HOLD, TicketStatus.CLOSED],
    TicketStatus.PENDING: [TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.CLOSED],
    TicketStatus.IN_PROGRESS: [TicketStatus.PENDING, TicketStatus.ON_HOLD, TicketStatus.RESOLVED, TicketStatus.CLOSED],
    TicketStatus.ON_HOLD: [TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.CLOSED],
    TicketStatus.RESOLVED: [TicketStatus.CLOSED, TicketStatus.REOPENED],
    TicketStatus.CLOSED: [TicketStatus.REOPENED],
    TicketStatus.REOPENED: [TicketStatus.OPEN, TicketStatus.IN_PROGRESS],
}


def _strip_html(html: str) -> str:
    return re.sub(r"<[^>]+>", " ", html).strip()


def _user_summary(user: User) -> dict:
    return {
        "id": str(user.id),
        "name": user.name,
        "email": user.email,
        "avatar_url": user.avatar_url,
    }


class TicketService:
    async def get_or_404(self, ticket_id: str, tenant_id) -> Ticket:
        ticket = await Ticket.get(ticket_id)
        if not ticket or str(ticket.tenant_id) != str(tenant_id):
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Ticket not found")
        return ticket

    async def _get_next_number(self, tenant_id) -> int:
        """Get the next auto-increment ticket number for a tenant."""
        last = await Ticket.find({"tenant_id": tenant_id}).sort("-number").limit(1).to_list()
        return (last[0].number + 1) if last else 1001

    async def _apply_sla(self, ticket: Ticket, tenant: Tenant) -> None:
        """Find and apply a matching SLA policy to the ticket."""
        if not tenant.settings.get("enable_sla", True):
            return

        # Match on priority, or find default
        policy = await SlaPolicy.find_one(
            {"tenant_id": tenant.id, "priority": ticket.priority.value, "is_active": True}
        )
        if not policy:
            policy = await SlaPolicy.find_one(
                {"tenant_id": tenant.id, "is_default": True, "is_active": True}
            )
        if not policy:
            return

        now = datetime.utcnow()
        first_response_due = now + timedelta(hours=policy.first_response_hours)
        resolution_due = now + timedelta(hours=policy.resolution_hours)

        ticket.sla = {
            "policy_id": str(policy.id),
            "policy_name": policy.name,
            "first_response_due_at": first_response_due.isoformat(),
            "resolution_due_at": resolution_due.isoformat(),
            "first_response_breached_at": None,
            "resolution_breached_at": None,
            "is_first_response_breached": False,
            "is_resolution_breached": False,
            "paused_at": None,
            "total_paused_ms": 0,
        }

    async def _log_event(self, ticket: Ticket, actor: User, event_type: EventType, payload: dict) -> None:
        """Append an immutable event to the ticket_events collection."""
        event = TicketEvent(
            ticket_id=ticket.id,
            tenant_id=ticket.tenant_id,
            type=event_type,
            actor_id=actor.id,
            actor=_user_summary(actor),
            payload=payload,
        )
        await event.insert()

    async def _broadcast(self, event: str, payload: dict, tenant_id: str) -> None:
        """Send a WebSocket broadcast to all connections in this tenant."""
        try:
            from app.websocket.manager import ws_manager
            await ws_manager.broadcast_to_tenant(tenant_id, event, payload)
        except Exception:
            pass  # WebSocket failures should not break HTTP responses

    def serialize(self, ticket: Ticket) -> dict:
        return {
            "id": str(ticket.id),
            "number": ticket.number,
            "tenant_id": str(ticket.tenant_id),
            "subject": ticket.subject,
            "description": ticket.description,
            "status": ticket.status.value,
            "priority": ticket.priority.value,
            "channel": ticket.channel.value,
            "category": ticket.category,
            "tags": ticket.tags,
            "reporter": ticket.reporter,
            "assignee": ticket.assignee,
            "team_id": str(ticket.team_id) if ticket.team_id else None,
            "team_name": ticket.team_name,
            "attachments": ticket.attachments,
            "sla": ticket.sla,
            "csat": ticket.csat,
            "first_response_at": ticket.first_response_at.isoformat() if ticket.first_response_at else None,
            "resolved_at": ticket.resolved_at.isoformat() if ticket.resolved_at else None,
            "closed_at": ticket.closed_at.isoformat() if ticket.closed_at else None,
            "last_customer_activity_at": ticket.last_customer_activity_at.isoformat() if ticket.last_customer_activity_at else None,
            "last_agent_activity_at": ticket.last_agent_activity_at.isoformat() if ticket.last_agent_activity_at else None,
            "comment_count": ticket.comment_count,
            "internal_note_count": ticket.internal_note_count,
            "is_starred": ticket.is_starred,
            "is_merged_into": str(ticket.is_merged_into) if ticket.is_merged_into else None,
            "merged_ticket_ids": [str(m) for m in ticket.merged_ticket_ids],
            "custom_fields": ticket.custom_fields,
            "metadata": ticket.metadata,
            "created_at": ticket.created_at.isoformat(),
            "updated_at": ticket.updated_at.isoformat(),
        }

    def serialize_summary(self, ticket: Ticket) -> dict:
        return {
            "id": str(ticket.id),
            "number": ticket.number,
            "tenant_id": str(ticket.tenant_id),
            "subject": ticket.subject,
            "status": ticket.status.value,
            "priority": ticket.priority.value,
            "category": ticket.category,
            "tags": ticket.tags,
            "reporter": ticket.reporter,
            "assignee": ticket.assignee,
            "team_id": str(ticket.team_id) if ticket.team_id else None,
            "sla": ticket.sla,
            "comment_count": ticket.comment_count,
            "created_at": ticket.created_at.isoformat(),
            "updated_at": ticket.updated_at.isoformat(),
        }

    # ─── Create ───────────────────────────────────────────────────────────────

    async def create_ticket(self, tenant: Tenant, reporter: User, data) -> Ticket:
        body_clean = bleach.clean(data.description, tags=ALLOWED_TAGS)
        number = await self._get_next_number(tenant.id)

        ticket = Ticket(
            number=number,
            tenant_id=tenant.id,
            subject=data.subject,
            description=body_clean,
            description_plain=_strip_html(body_clean),
            priority=TicketPriority(data.priority.value),
            channel=data.channel,
            category=data.category,
            tags=data.tags or [],
            reporter_id=reporter.id,
            reporter=_user_summary(reporter),
            last_customer_activity_at=datetime.utcnow(),
        )

        # Apply SLA
        await self._apply_sla(ticket, tenant)

        # Handle assignee
        if data.assignee_id:
            assignee = await User.get(data.assignee_id)
            if assignee:
                ticket.assignee_id = assignee.id
                ticket.assignee = _user_summary(assignee)
                ticket.status = TicketStatus.IN_PROGRESS

        await ticket.insert()
        await self._log_event(ticket, reporter, EventType.CREATED, {"priority": ticket.priority.value})
        await self._broadcast("ticket.created", self.serialize_summary(ticket), str(tenant.id))

        # Notify assignee
        if ticket.assignee_id:
            from app.services.notification_service import notification_service
            from app.models.notification import NotificationType
            await notification_service.create_notification(
                tenant_id=str(tenant.id),
                user_id=str(ticket.assignee_id),
                n_type=NotificationType.TICKET_ASSIGNED,
                title=f"Ticket #{ticket.number} assigned to you",
                message=ticket.subject,
                ticket=ticket,
            )

        return ticket

    # ─── Update ───────────────────────────────────────────────────────────────

    async def update_ticket(self, ticket_id: str, tenant: Tenant, actor: User, data) -> Ticket:
        ticket = await self.get_or_404(ticket_id, tenant.id)
        changes: dict = {}

        if data.subject is not None and data.subject != ticket.subject:
            changes["subject_old"] = ticket.subject
            ticket.subject = data.subject
        if data.description is not None:
            clean = bleach.clean(data.description, tags=ALLOWED_TAGS)
            ticket.description = clean
            ticket.description_plain = _strip_html(clean)
        if data.status is not None:
            new_status = TicketStatus(data.status.value)
            if new_status not in VALID_TRANSITIONS.get(ticket.status, []):
                from fastapi import HTTPException
                raise HTTPException(400, f"Cannot transition from {ticket.status.value} to {new_status.value}")
            changes["status_old"] = ticket.status.value
            changes["status_new"] = new_status.value
            ticket.status = new_status
        if data.priority is not None:
            changes["priority_old"] = ticket.priority.value
            changes["priority_new"] = data.priority.value
            ticket.priority = TicketPriority(data.priority.value)
        if data.category is not None:
            ticket.category = data.category
        if data.tags is not None:
            ticket.tags = data.tags
        if data.assignee_id is not None:
            assignee = await User.get(data.assignee_id)
            if assignee:
                ticket.assignee_id = assignee.id
                ticket.assignee = _user_summary(assignee)
        if data.custom_fields is not None:
            ticket.custom_fields.update(data.custom_fields)

        ticket.updated_at = datetime.utcnow()
        await ticket.save()

        if changes:
            await self._log_event(ticket, actor, EventType.STATUS_CHANGED if "status_new" in changes else EventType.TAGS_CHANGED, changes)
            await self._broadcast("ticket.updated", self.serialize_summary(ticket), str(tenant.id))

        return ticket

    # ─── Delete ───────────────────────────────────────────────────────────────

    async def delete_ticket(self, ticket_id: str, tenant_id, actor: User) -> None:
        ticket = await self.get_or_404(ticket_id, tenant_id)
        await Comment.find({"ticket_id": ticket.id}).delete()
        await TicketEvent.find({"ticket_id": ticket.id}).delete()
        await ticket.delete()

    # ─── Assign ───────────────────────────────────────────────────────────────

    async def assign_ticket(self, ticket_id: str, tenant: Tenant, actor: User, body) -> Ticket:
        ticket = await self.get_or_404(ticket_id, tenant.id)
        old_assignee_id = str(ticket.assignee_id) if ticket.assignee_id else None

        if body.assignee_id:
            assignee = await User.get(body.assignee_id)
            if not assignee:
                from fastapi import HTTPException
                raise HTTPException(404, "Assignee not found")
            ticket.assignee_id = assignee.id
            ticket.assignee = _user_summary(assignee)
        else:
            ticket.assignee_id = None
            ticket.assignee = None

        ticket.updated_at = datetime.utcnow()
        await ticket.save()
        await self._log_event(ticket, actor, EventType.ASSIGNEE_CHANGED, {
            "old_assignee_id": old_assignee_id,
            "new_assignee_id": body.assignee_id,
        })
        await self._broadcast("ticket.assigned", self.serialize_summary(ticket), str(tenant.id))
        return ticket

    # ─── Status change ────────────────────────────────────────────────────────

    async def change_status(
        self, ticket_id: str, tenant: Tenant, actor: User, new_status: str, note: Optional[str]
    ) -> Ticket:
        ticket = await self.get_or_404(ticket_id, tenant.id)
        target = TicketStatus(new_status)

        if target not in VALID_TRANSITIONS.get(ticket.status, []):
            from fastapi import HTTPException
            raise HTTPException(400, f"Invalid status transition: {ticket.status.value} → {new_status}")

        old_status = ticket.status
        ticket.status = target
        now = datetime.utcnow()

        if target == TicketStatus.RESOLVED:
            ticket.resolved_at = now
        elif target == TicketStatus.CLOSED:
            ticket.closed_at = now
        elif target == TicketStatus.REOPENED:
            ticket.resolved_at = None
            ticket.closed_at = None

        ticket.updated_at = now
        await ticket.save()
        await self._log_event(ticket, actor, EventType.STATUS_CHANGED, {
            "old": old_status.value, "new": new_status, "note": note
        })
        await self._broadcast("ticket.status_changed", {
            "id": str(ticket.id), "number": ticket.number, "status": new_status
        }, str(tenant.id))
        return ticket

    # ─── Snooze ───────────────────────────────────────────────────────────────

    async def snooze_ticket(self, ticket_id: str, tenant: Tenant, actor: User, snooze_until: datetime) -> Ticket:
        ticket = await self.get_or_404(ticket_id, tenant.id)
        ticket.snoozed_until = snooze_until
        ticket.status = TicketStatus.ON_HOLD
        ticket.updated_at = datetime.utcnow()
        await ticket.save()
        await self._log_event(ticket, actor, EventType.SNOOZED, {"snooze_until": snooze_until.isoformat()})
        return ticket

    # ─── Merge ────────────────────────────────────────────────────────────────

    async def merge_tickets(self, source_id: str, target_id: str, tenant: Tenant, actor: User) -> Ticket:
        source = await self.get_or_404(source_id, tenant.id)
        target = await self.get_or_404(target_id, tenant.id)

        source.is_merged_into = target.id
        source.status = TicketStatus.CLOSED
        source.closed_at = datetime.utcnow()
        source.updated_at = datetime.utcnow()
        await source.save()

        target.merged_ticket_ids.append(source.id)
        target.updated_at = datetime.utcnow()
        await target.save()

        await self._log_event(source, actor, EventType.MERGED, {"merged_into": str(target.id)})
        return target

    # ─── Bulk ─────────────────────────────────────────────────────────────────

    async def bulk_action(self, body, tenant: Tenant, actor: User) -> int:
        affected = 0
        for ticket_id in body.ticket_ids:
            try:
                ticket = await self.get_or_404(ticket_id, tenant.id)
                payload = body.payload or {}
                if body.action == "assign":
                    assignee = await User.get(payload.get("assignee_id", ""))
                    if assignee:
                        ticket.assignee_id = assignee.id
                        ticket.assignee = _user_summary(assignee)
                elif body.action == "status":
                    new_s = TicketStatus(payload.get("status", ticket.status.value))
                    if new_s in VALID_TRANSITIONS.get(ticket.status, []):
                        ticket.status = new_s
                elif body.action == "priority":
                    ticket.priority = TicketPriority(payload.get("priority", ticket.priority.value))
                elif body.action == "delete":
                    await self.delete_ticket(ticket_id, tenant.id, actor)
                    affected += 1
                    continue
                ticket.updated_at = datetime.utcnow()
                await ticket.save()
                affected += 1
            except Exception:
                continue
        return affected

    # ─── Add comment ──────────────────────────────────────────────────────────

    async def add_comment(self, ticket_id: str, tenant: Tenant, actor: User, body: dict) -> Comment:
        ticket = await self.get_or_404(ticket_id, tenant.id)
        raw_body = body.get("body", "")
        is_internal = body.get("is_internal", False)
        clean_body = bleach.clean(raw_body, tags=ALLOWED_TAGS)

        comment = Comment(
            ticket_id=ticket.id,
            tenant_id=tenant.id,
            author_id=actor.id,
            author=_user_summary(actor),
            body=clean_body,
            body_plain=_strip_html(clean_body),
            is_internal=is_internal,
            mentions=body.get("mentions", []),
        )
        await comment.insert()

        # Update ticket counters
        if is_internal:
            ticket.internal_note_count += 1
        else:
            ticket.comment_count += 1

        # Track activity
        ticket.updated_at = datetime.utcnow()
        from app.models.user import UserRole
        if actor.role == UserRole.CUSTOMER:
            ticket.last_customer_activity_at = datetime.utcnow()
        else:
            ticket.last_agent_activity_at = datetime.utcnow()
            # Record first response if not yet set
            if not ticket.first_response_at and not is_internal:
                ticket.first_response_at = datetime.utcnow()

        await ticket.save()

        await self._broadcast("ticket.comment_added", {
            "ticket_id": str(ticket.id),
            "ticket_number": ticket.number,
            "is_internal": is_internal,
            "author": _user_summary(actor),
        }, str(tenant.id))

        return comment


ticket_service = TicketService()
