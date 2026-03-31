"""Notifications router."""
from __future__ import annotations

from typing import Optional

from beanie import PydanticObjectId
from fastapi import APIRouter, Query

from app.core.dependencies import CurrentTenant, CurrentUser
from app.models.notification import Notification
from app.schemas.common import ok, paginated
from app.schemas.notification import (
    MarkAllReadRequest,
    MarkReadRequest,
    NotificationPreferencesUpdateRequest,
)
from datetime import datetime

router = APIRouter()


def _notif_out(n: Notification) -> dict:
    return {
        "id": str(n.id),
        "tenant_id": str(n.tenant_id),
        "user_id": str(n.user_id),
        "type": n.type.value,
        "title": n.title,
        "message": n.message,
        "is_read": n.is_read,
        "read_at": n.read_at.isoformat() if n.read_at else None,
        "ticket_id": str(n.ticket_id) if n.ticket_id else None,
        "ticket_number": n.ticket_number,
        "ticket_subject": n.ticket_subject,
        "action_url": n.action_url,
        "metadata": n.metadata,
        "created_at": n.created_at.isoformat(),
    }


@router.get("")
async def list_notifications(
    tenant: CurrentTenant,
    current_user: CurrentUser,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    unread_only: Optional[bool] = Query(None),
) -> dict:
    query: dict = {"tenant_id": tenant.id, "user_id": current_user.id}
    if unread_only:
        query["is_read"] = False

    total = await Notification.find(query).count()
    notifications = (
        await Notification.find(query)
        .sort("-created_at")
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list()
    )
    return paginated([_notif_out(n) for n in notifications], page, page_size, total)


@router.get("/summary")
async def get_summary(tenant: CurrentTenant, current_user: CurrentUser) -> dict:
    unread = await Notification.find({"tenant_id": tenant.id, "user_id": current_user.id, "is_read": False}).count()
    total = await Notification.find({"tenant_id": tenant.id, "user_id": current_user.id}).count()
    return ok({"unread_count": unread, "total_count": total})


@router.patch("/{notification_id}")
async def mark_read(
    notification_id: str,
    body: MarkReadRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    notif = await Notification.get(notification_id)
    if not notif or str(notif.user_id) != str(current_user.id):
        return ok(None, message="Not found")
    notif.is_read = body.is_read
    notif.read_at = datetime.utcnow() if body.is_read else None
    await notif.save()
    return ok(_notif_out(notif))


@router.post("/mark-all-read")
async def mark_all_read(
    body: MarkAllReadRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    query: dict = {"tenant_id": tenant.id, "user_id": current_user.id, "is_read": False}
    if body.before_date:
        query["created_at"] = {"$lte": body.before_date}
    result = await Notification.find(query).update({"$set": {"is_read": True, "read_at": datetime.utcnow()}})
    return ok({"count": result.modified_count if result else 0})


@router.delete("/clear-read")
async def clear_read(tenant: CurrentTenant, current_user: CurrentUser) -> dict:
    result = await Notification.find(
        {"tenant_id": tenant.id, "user_id": current_user.id, "is_read": True}
    ).delete()
    return ok({"count": result.deleted_count if result else 0})


@router.get("/preferences")
async def get_preferences(tenant: CurrentTenant, current_user: CurrentUser) -> dict:
    return ok(current_user.notification_preferences or {})


@router.put("/preferences")
async def update_preferences(
    body: NotificationPreferencesUpdateRequest,
    tenant: CurrentTenant,
    current_user: CurrentUser,
) -> dict:
    prefs = current_user.notification_preferences or {}
    if body.email is not None:
        prefs["email"] = body.email
    if body.in_app is not None:
        prefs["in_app"] = body.in_app
    if body.digest is not None:
        prefs["digest"] = body.digest
    current_user.notification_preferences = prefs
    current_user.updated_at = datetime.utcnow()
    await current_user.save()
    return ok(prefs)
