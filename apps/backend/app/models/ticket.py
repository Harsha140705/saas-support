"""Ticket Beanie document model with full field definitions and compound indexes."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field


class TicketStatus(str, Enum):
    OPEN = "open"
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    ON_HOLD = "on_hold"
    RESOLVED = "resolved"
    CLOSED = "closed"
    REOPENED = "reopened"


class TicketPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"
    CRITICAL = "critical"


class TicketChannel(str, Enum):
    EMAIL = "email"
    PORTAL = "portal"
    API = "api"
    CHAT = "chat"
    PHONE = "phone"
    SOCIAL = "social"


class SlaState(dict):
    policy_id: str
    policy_name: str
    first_response_due_at: datetime
    resolution_due_at: datetime
    first_response_breached_at: Optional[datetime]
    resolution_breached_at: Optional[datetime]
    is_first_response_breached: bool
    is_resolution_breached: bool
    paused_at: Optional[datetime]
    total_paused_ms: int


class AttachmentEmbed(dict):
    id: str
    filename: str
    content_type: str
    size_bytes: int
    s3_key: str
    url: str
    thumbnail_url: Optional[str]
    uploaded_by: str
    uploaded_at: datetime


class UserSummaryEmbed(dict):
    id: str
    name: str
    email: str
    avatar_url: Optional[str]


class CsatResponse(dict):
    score: int  # 1-5
    comment: Optional[str]
    submitted_at: datetime


class Ticket(Document):
    number: Indexed(int)  # type: ignore[valid-type]  # auto-increment per tenant
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    subject: str
    description: str  # rich HTML
    description_plain: str = ""  # stripped for search
    status: TicketStatus = TicketStatus.OPEN
    priority: TicketPriority = TicketPriority.MEDIUM
    channel: TicketChannel = TicketChannel.PORTAL
    category: Optional[str] = None
    tags: List[str] = Field(default_factory=list)

    # People
    reporter_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    reporter: dict = Field(default_factory=dict)  # UserSummaryEmbed
    assignee_id: Optional[PydanticObjectId] = None
    assignee: Optional[dict] = None  # UserSummaryEmbed
    team_id: Optional[PydanticObjectId] = None
    team_name: Optional[str] = None

    # Content
    attachments: List[dict] = Field(default_factory=list)  # AttachmentEmbed[]
    comment_count: int = 0
    internal_note_count: int = 0

    # SLA
    sla: Optional[dict] = None  # SlaState embed

    # CSAT
    csat: Optional[dict] = None  # CsatResponse embed

    # Activity timestamps
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    last_customer_activity_at: Optional[datetime] = None
    last_agent_activity_at: Optional[datetime] = None
    snoozed_until: Optional[datetime] = None

    # Merge
    is_merged_into: Optional[PydanticObjectId] = None
    merged_ticket_ids: List[PydanticObjectId] = Field(default_factory=list)

    is_starred: bool = False
    custom_fields: Dict[str, str] = Field(default_factory=dict)
    metadata: Dict[str, str] = Field(default_factory=dict)

    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "tickets"
        indexes = [
            [("tenant_id", 1), ("number", 1)],         # unique ticket number per tenant
            [("tenant_id", 1), ("status", 1)],
            [("tenant_id", 1), ("priority", 1)],
            [("tenant_id", 1), ("assignee_id", 1)],
            [("tenant_id", 1), ("team_id", 1)],
            [("tenant_id", 1), ("created_at", -1)],
            [("tenant_id", 1), ("updated_at", -1)],
            [("tenant_id", 1), ("status", 1), ("priority", 1)],
            [("tenant_id", 1), ("sla.resolution_due_at", 1)],
            "tags",
            "reporter_id",
            # Text search index
            [("subject", "text"), ("description_plain", "text"), ("tags", "text")],
        ]
