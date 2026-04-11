"""Notification Pydantic v2 schemas."""
from __future__ import annotations

from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel


class NotificationOut(BaseModel):
    id: str
    tenant_id: str
    user_id: str
    type: str
    title: str
    message: str
    is_read: bool
    read_at: Optional[datetime] = None
    ticket_id: Optional[str] = None
    ticket_number: Optional[int] = None
    ticket_subject: Optional[str] = None
    action_url: Optional[str] = None
    metadata: Dict[str, str] = {}
    created_at: datetime


class NotificationSummaryOut(BaseModel):
    unread_count: int
    total_count: int


class MarkReadRequest(BaseModel):
    is_read: bool = True


class MarkAllReadRequest(BaseModel):
    before_date: Optional[datetime] = None


class NotificationPreferencesOut(BaseModel):
    email: dict = {}
    in_app: dict = {}
    digest: dict = {}


class NotificationPreferencesUpdateRequest(BaseModel):
    email: Optional[dict] = None
    in_app: Optional[dict] = None
    digest: Optional[dict] = None
