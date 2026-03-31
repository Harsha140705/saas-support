"""TicketEvent Beanie document model — immutable audit log."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Dict, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field


class EventType(str, Enum):
    CREATED = "created"
    STATUS_CHANGED = "status_changed"
    PRIORITY_CHANGED = "priority_changed"
    ASSIGNEE_CHANGED = "assignee_changed"
    TEAM_CHANGED = "team_changed"
    CATEGORY_CHANGED = "category_changed"
    TAGS_CHANGED = "tags_changed"
    SLA_BREACHED = "sla_breached"
    SLA_PAUSED = "sla_paused"
    SLA_RESUMED = "sla_resumed"
    ATTACHMENT_ADDED = "attachment_added"
    ATTACHMENT_REMOVED = "attachment_removed"
    MERGED = "merged"
    TICKET_SPLIT = "ticket_split"
    REOPENED = "reopened"
    SUBJECT_CHANGED = "subject_changed"
    CUSTOM_FIELD_CHANGED = "custom_field_changed"
    SNOOZED = "snoozed"
    SNOOZE_EXPIRED = "snooze_expired"


class TicketEvent(Document):
    ticket_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    type: EventType
    actor_id: PydanticObjectId
    actor: dict = Field(default_factory=dict)  # UserSummaryEmbed
    payload: Dict = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "ticket_events"
        indexes = [
            [("ticket_id", 1), ("created_at", 1)],
            [("tenant_id", 1), ("created_at", -1)],
            "type",
        ]
