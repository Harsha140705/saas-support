"""Tickets router — full CRUD + comments + attachments + bulk + search."""
from __future__ import annotations

import re
from datetime import datetime
from typing import List, Optional

import bleach
from beanie import PydanticObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.dependencies import CurrentTenant, CurrentUser, require_agent
from app.schemas.common import ok, paginated
from app.schemas.ticket import (
    BulkTicketActionRequest,
    PresignedUrlRequest,
    TicketAssignRequest,
    TicketCreateRequest,
    TicketMergeRequest,
    TicketSnoozeRequest,
    TicketStatusChangeRequest,
    TicketUpdateRequest,
)
from app.services.s3_service import s3_service
from app.services.ticket_service import ticket_service

router = APIRouter()

ALLOWED_HTML_TAGS = ["p", "br", "b", "i", "u", "a", "ul", "ol", "li", "code", "pre", "h1", "h2", "h3", "blockquote", "strong", "em"]


def _strip_html(html: str) -> str:
    """Strip HTML to plain text for search indexing."""
    return re.sub(r"<[^>]+>", " ", html).strip()


# ─── GET /tickets ─────────────────────────────────────────────────────────────

@router.get("")
async def list_tickets(
    tenant: CurrentTenant,
    current_user: CurrentUser,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    assignee_id: Optional[str] = Query(None),
    team_id: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    tags: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    sort_order: str = Query("desc"),
    search: Optional[str] = Query(None),
) -> dict:
    from app.models.ticket import Ticket

    query_filter: dict = {"tenant_id": tenant.id}
    if status:
        query_filter["status"] = status
    if priority:
        query_filter["priority"] = priority
    if assignee_id:
        query_filter["assignee_id"] = PydanticObjectId(assignee_id)
    if team_id:
        query_filter["team_id"] = PydanticObjectId(team_id)
    if category:
        query_filter["category"] = category
    if tags:
        query_filter["tags"] = {"$in": tags.split(",")}

    sort_dir = -1 if sort_order == "desc" else 1
    sort_field = sort_by.replace("createdAt", "created_at").replace("updatedAt", "updated_at")

    if search:
        query_filter["$text"] = {"$search": search}

    total = await Ticket.find(query_filter).count()
    tickets = await (
        Ticket.find(query_filter)
        .sort((sort_field, sort_dir))
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list()
    )

    def _ticket_summary(t: Ticket) -> dict:
        return {
            "id": str(t.id),
            "number": t.number,
            "tenant_id": str(t.tenant_id),
            "subject": t.subject,
            "status": t.status.value,
            "priority": t.priority.value,
            "category": t.category,
            "tags": t.tags,
            "reporter": t.reporter,
            "assignee": t.assignee,
            "team_id": str(t.team_id) if t.team_id else None,
            "sla": t.sla,
            "comment_count": t.comment_count,
            "created_at": t.created_at.isoformat(),
            "updated_at": t.updated_at.isoformat(),
        }

    return paginated(
        items=[_ticket_summary(t) for t in tickets],
        page=page,
        page_size=page_size,
        total=total,
    )


# ─── POST /tickets ────────────────────────────────────────────────────────────

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_ticket(
    body: TicketCreateRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    ticket = await ticket_service.create_ticket(
        tenant=tenant,
        reporter=current_user,
        data=body,
    )
    return ok(ticket_service.serialize(ticket), message="Ticket created")


# ─── GET /tickets/search ─────────────────────────────────────────────────────

@router.get("/search")
async def search_tickets(
    tenant: CurrentTenant,
    current_user: CurrentUser,
    q: str = Query(min_length=2),
    limit: int = Query(10, ge=1, le=50),
) -> dict:
    from app.models.ticket import Ticket
    tickets = await Ticket.find({"tenant_id": tenant.id, "$text": {"$search": q}}).limit(limit).to_list()
    return ok([ticket_service.serialize_summary(t) for t in tickets])


# ─── GET /tickets/{ticket_id} ─────────────────────────────────────────────────

@router.get("/{ticket_id}")
async def get_ticket(
    ticket_id: str,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    ticket = await ticket_service.get_or_404(ticket_id, tenant.id)
    return ok(ticket_service.serialize(ticket))


# ─── PATCH /tickets/{ticket_id} ───────────────────────────────────────────────

@router.patch("/{ticket_id}")
async def update_ticket(
    ticket_id: str,
    body: TicketUpdateRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    ticket = await ticket_service.update_ticket(ticket_id, tenant, current_user, body)
    return ok(ticket_service.serialize(ticket))


# ─── DELETE /tickets/{ticket_id} ──────────────────────────────────────────────

@router.delete("/{ticket_id}", dependencies=[require_agent()])
async def delete_ticket(
    ticket_id: str,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    await ticket_service.delete_ticket(ticket_id, tenant.id, current_user)
    return ok(None, message="Ticket deleted")


# ─── POST /tickets/bulk ───────────────────────────────────────────────────────

@router.post("/bulk", dependencies=[require_agent()])
async def bulk_update(
    body: BulkTicketActionRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    affected = await ticket_service.bulk_action(body, tenant, current_user)
    return ok({"affected": affected})


# ─── POST /tickets/{ticket_id}/assign ────────────────────────────────────────

@router.post("/{ticket_id}/assign", dependencies=[require_agent()])
async def assign_ticket(
    ticket_id: str,
    body: TicketAssignRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    ticket = await ticket_service.assign_ticket(ticket_id, tenant, current_user, body)
    return ok(ticket_service.serialize(ticket))


# ─── POST /tickets/{ticket_id}/status ────────────────────────────────────────

@router.post("/{ticket_id}/status")
async def change_status(
    ticket_id: str,
    body: TicketStatusChangeRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    ticket = await ticket_service.change_status(ticket_id, tenant, current_user, body.status.value, body.note)
    return ok(ticket_service.serialize(ticket))


# ─── POST /tickets/{ticket_id}/snooze ────────────────────────────────────────

@router.post("/{ticket_id}/snooze", dependencies=[require_agent()])
async def snooze_ticket(
    ticket_id: str,
    body: TicketSnoozeRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    ticket = await ticket_service.snooze_ticket(ticket_id, tenant, current_user, body.snooze_until)
    return ok(ticket_service.serialize(ticket))


# ─── POST /tickets/{ticket_id}/merge ─────────────────────────────────────────

@router.post("/{ticket_id}/merge", dependencies=[require_agent()])
async def merge_tickets(
    ticket_id: str,
    body: TicketMergeRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    ticket = await ticket_service.merge_tickets(ticket_id, body.target_id, tenant, current_user)
    return ok(ticket_service.serialize(ticket))


# ─── GET /tickets/{ticket_id}/comments ───────────────────────────────────────

@router.get("/{ticket_id}/comments")
async def get_comments(
    ticket_id: str,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    from app.models.comment import Comment
    from beanie import PydanticObjectId

    ticket = await ticket_service.get_or_404(ticket_id, tenant.id)
    include_internal = current_user.role.value in ("agent", "supervisor", "admin", "super_admin")
    query = {"ticket_id": ticket.id, "tenant_id": tenant.id}
    if not include_internal:
        query["is_internal"] = False

    comments = await Comment.find(query).sort("created_at").to_list()

    def _comment_out(c) -> dict:
        return {
            "id": str(c.id),
            "ticket_id": str(c.ticket_id),
            "tenant_id": str(c.tenant_id),
            "author": c.author,
            "body": c.body,
            "body_plain": c.body_plain,
            "is_internal": c.is_internal,
            "attachments": c.attachments,
            "mentions": c.mentions,
            "is_edited": c.is_edited,
            "edited_at": c.edited_at.isoformat() if c.edited_at else None,
            "parent_id": str(c.parent_id) if c.parent_id else None,
            "reactions": c.reactions,
            "created_at": c.created_at.isoformat(),
            "updated_at": c.updated_at.isoformat(),
        }

    return ok([_comment_out(c) for c in comments])


# ─── POST /tickets/{ticket_id}/comments ──────────────────────────────────────

@router.post("/{ticket_id}/comments", status_code=status.HTTP_201_CREATED)
async def add_comment(
    ticket_id: str,
    body: dict,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    from app.services.ticket_service import ticket_service as ts
    comment = await ts.add_comment(ticket_id, tenant, current_user, body)
    return ok({
        "id": str(comment.id),
        "ticket_id": str(comment.ticket_id),
        "author": comment.author,
        "body": comment.body,
        "is_internal": comment.is_internal,
        "created_at": comment.created_at.isoformat(),
        "updated_at": comment.updated_at.isoformat(),
    }, message="Comment added")


# ─── PATCH /tickets/{ticket_id}/comments/{comment_id} ────────────────────────

@router.patch("/{ticket_id}/comments/{comment_id}")
async def update_comment(
    ticket_id: str,
    comment_id: str,
    body: dict,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    from app.models.comment import Comment
    comment = await Comment.get(comment_id)
    if not comment or str(comment.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="Comment not found")
    if str(comment.author_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Cannot edit someone else's comment")

    comment.body = bleach.clean(body.get("body", comment.body), tags=ALLOWED_HTML_TAGS)
    comment.body_plain = _strip_html(comment.body)
    comment.is_edited = True
    comment.edited_at = datetime.utcnow()
    comment.updated_at = datetime.utcnow()
    await comment.save()
    return ok({"id": str(comment.id), "body": comment.body, "is_edited": True})


# ─── DELETE /tickets/{ticket_id}/comments/{comment_id} ───────────────────────

@router.delete("/{ticket_id}/comments/{comment_id}")
async def delete_comment(
    ticket_id: str,
    comment_id: str,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    from app.models.comment import Comment
    comment = await Comment.get(comment_id)
    if not comment or str(comment.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="Comment not found")
    if str(comment.author_id) != str(current_user.id) and current_user.role.value not in ("admin", "super_admin"):
        raise HTTPException(status_code=403, detail="Cannot delete this comment")
    await comment.delete()
    return ok(None, message="Comment deleted")


# ─── GET /tickets/{ticket_id}/events ─────────────────────────────────────────

@router.get("/{ticket_id}/events")
async def list_ticket_events(
    ticket_id: str,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    from app.models.ticket_event import TicketEvent

    ticket = await ticket_service.get_or_404(ticket_id, tenant.id)
    events = await TicketEvent.find(
        TicketEvent.ticket_id == ticket.id,
        TicketEvent.tenant_id == tenant.id,
    ).sort("-created_at").to_list()

    def _event_out(e) -> dict:
        return {
            "id": str(e.id),
            "type": e.type.value,
            "actor": e.actor,
            "payload": e.payload,
            "created_at": e.created_at.isoformat(),
        }

    return ok([_event_out(e) for e in events])


# ─── POST /tickets/{ticket_id}/attachments/presign ────────────────────────────

@router.post("/{ticket_id}/attachments/presign")
async def presign_attachment(
    ticket_id: str,
    body: PresignedUrlRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    ticket = await ticket_service.get_or_404(ticket_id, tenant.id)
    presign = await s3_service.generate_presigned_upload(
        tenant_id=str(tenant.id),
        ticket_id=ticket_id,
        filename=body.filename,
        content_type=body.content_type,
    )
    return ok(presign)


# ─── POST /tickets/{ticket_id}/attachments/{file_id}/confirm ─────────────────

@router.post("/{ticket_id}/attachments/{file_id}/confirm")
async def confirm_attachment(
    ticket_id: str,
    file_id: str,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    attachment = await s3_service.confirm_upload(
        tenant_id=str(tenant.id),
        ticket_id=ticket_id,
        file_id=file_id,
        user=current_user,
    )
    ticket = await ticket_service.get_or_404(ticket_id, tenant.id)
    ticket.attachments.append(attachment)
    ticket.updated_at = datetime.utcnow()
    await ticket.save()
    return ok(attachment)


# ─── DELETE /tickets/{ticket_id}/attachments/{attachment_id} ─────────────────

@router.delete("/{ticket_id}/attachments/{attachment_id}")
async def delete_attachment(
    ticket_id: str,
    attachment_id: str,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    ticket = await ticket_service.get_or_404(ticket_id, tenant.id)
    ticket.attachments = [a for a in ticket.attachments if a.get("id") != attachment_id]
    ticket.updated_at = datetime.utcnow()
    await ticket.save()
    await s3_service.delete_file(attachment_id)
    return ok(None, message="Attachment deleted")
