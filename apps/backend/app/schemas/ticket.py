"""Ticket Pydantic v2 schemas."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional

from pydantic import BaseModel, Field


class TicketStatusEnum(str, Enum):
    OPEN = "open"
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    ON_HOLD = "on_hold"
    RESOLVED = "resolved"
    CLOSED = "closed"
    REOPENED = "reopened"


class TicketPriorityEnum(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"
    CRITICAL = "critical"


class TicketChannelEnum(str, Enum):
    EMAIL = "email"
    PORTAL = "portal"
    API = "api"
    CHAT = "chat"
    PHONE = "phone"
    SOCIAL = "social"


class UserSummaryOut(BaseModel):
    id: str
    name: str
    email: str
    avatar_url: Optional[str] = None


class AttachmentOut(BaseModel):
    id: str
    filename: str
    content_type: str
    size_bytes: int
    url: str
    thumbnail_url: Optional[str] = None
    uploaded_by: str
    uploaded_at: datetime


class SlaStateOut(BaseModel):
    policy_id: str
    policy_name: str
    first_response_due_at: datetime
    resolution_due_at: datetime
    first_response_breached_at: Optional[datetime] = None
    resolution_breached_at: Optional[datetime] = None
    is_first_response_breached: bool
    is_resolution_breached: bool
    paused_at: Optional[datetime] = None
    total_paused_ms: int = 0


class CsatResponseOut(BaseModel):
    score: int
    comment: Optional[str] = None
    submitted_at: datetime


class TicketOut(BaseModel):
    id: str
    number: int
    tenant_id: str
    subject: str
    description: str
    status: TicketStatusEnum
    priority: TicketPriorityEnum
    channel: TicketChannelEnum
    category: Optional[str] = None
    tags: List[str] = []
    reporter: UserSummaryOut
    assignee: Optional[UserSummaryOut] = None
    team_id: Optional[str] = None
    team_name: Optional[str] = None
    attachments: List[AttachmentOut] = []
    sla: Optional[SlaStateOut] = None
    csat: Optional[CsatResponseOut] = None
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    last_customer_activity_at: Optional[datetime] = None
    last_agent_activity_at: Optional[datetime] = None
    comment_count: int = 0
    internal_note_count: int = 0
    is_starred: bool = False
    is_merged_into: Optional[str] = None
    merged_ticket_ids: List[str] = []
    custom_fields: Dict[str, str] = {}
    metadata: Dict[str, str] = {}
    created_at: datetime
    updated_at: datetime


class TicketSummaryOut(BaseModel):
    id: str
    number: int
    tenant_id: str
    subject: str
    status: TicketStatusEnum
    priority: TicketPriorityEnum
    category: Optional[str] = None
    tags: List[str] = []
    reporter: UserSummaryOut
    assignee: Optional[UserSummaryOut] = None
    team_id: Optional[str] = None
    sla: Optional[dict] = None
    comment_count: int = 0
    created_at: datetime
    updated_at: datetime


class TicketCreateRequest(BaseModel):
    subject: str = Field(min_length=5, max_length=255)
    description: str = Field(min_length=10)
    priority: TicketPriorityEnum = TicketPriorityEnum.MEDIUM
    category: Optional[str] = None
    tags: List[str] = Field(default_factory=list)
    assignee_id: Optional[str] = None
    team_id: Optional[str] = None
    channel: TicketChannelEnum = TicketChannelEnum.PORTAL
    attachment_ids: List[str] = Field(default_factory=list)
    custom_fields: Dict[str, str] = Field(default_factory=dict)


class TicketUpdateRequest(BaseModel):
    subject: Optional[str] = Field(None, min_length=5, max_length=255)
    description: Optional[str] = None
    status: Optional[TicketStatusEnum] = None
    priority: Optional[TicketPriorityEnum] = None
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    assignee_id: Optional[str] = None
    team_id: Optional[str] = None
    custom_fields: Optional[Dict[str, str]] = None


class TicketStatusChangeRequest(BaseModel):
    status: TicketStatusEnum
    note: Optional[str] = None


class TicketAssignRequest(BaseModel):
    assignee_id: Optional[str] = None
    team_id: Optional[str] = None


class TicketSnoozeRequest(BaseModel):
    snooze_until: datetime


class BulkTicketActionRequest(BaseModel):
    ticket_ids: List[str] = Field(min_length=1)
    action: str  # assign | unassign | status | priority | tag | delete | merge
    payload: Optional[dict] = None


class TicketMergeRequest(BaseModel):
    target_id: str


class PresignedUrlRequest(BaseModel):
    filename: str
    content_type: str


class PresignedUrlOut(BaseModel):
    upload_url: str
    key: str
    file_id: str
    expires_at: datetime
