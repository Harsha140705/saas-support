"""Notification Beanie document model."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Dict, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field


class NotificationType(str, Enum):
    TICKET_ASSIGNED = "ticket_assigned"
    TICKET_UPDATED = "ticket_updated"
    COMMENT_ADDED = "comment_added"
    INTERNAL_NOTE_ADDED = "internal_note_added"
    MENTIONED = "mentioned"
    SLA_WARNING = "sla_warning"
    SLA_BREACH = "sla_breach"
    TICKET_RESOLVED = "ticket_resolved"
    TICKET_REOPENED = "ticket_reopened"
    TEAM_MENTION = "team_mention"
    DIGEST_READY = "digest_ready"
    SYSTEM_ALERT = "system_alert"


class Notification(Document):
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    user_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    type: NotificationType
    title: str
    message: str
    is_read: bool = False
    read_at: Optional[datetime] = None
    ticket_id: Optional[PydanticObjectId] = None
    ticket_number: Optional[int] = None
    ticket_subject: Optional[str] = None
    action_url: Optional[str] = None
    metadata: Dict[str, str] = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "notifications"
        indexes = [
            [("tenant_id", 1), ("user_id", 1), ("created_at", -1)],
            [("tenant_id", 1), ("user_id", 1), ("is_read", 1)],
            "ticket_id",
        ]
