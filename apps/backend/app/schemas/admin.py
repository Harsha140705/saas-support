"""Admin Pydantic v2 schemas: users, teams, SLA policies, settings, webhooks."""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, EmailStr, Field


# ─── Users ────────────────────────────────────────────────────────────────────

class InviteUserRequest(BaseModel):
    email: EmailStr
    role: str
    team_ids: List[str] = Field(default_factory=list)


class UpdateUserRequest(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    team_ids: Optional[List[str]] = None
    is_active: Optional[bool] = None


# ─── Teams ────────────────────────────────────────────────────────────────────

class TeamMemberOut(BaseModel):
    user_id: str
    name: str
    email: str
    avatar_url: Optional[str] = None
    role: str
    joined_at: datetime


class TeamOut(BaseModel):
    id: str
    tenant_id: str
    name: str
    description: Optional[str] = None
    avatar_url: Optional[str] = None
    color: Optional[str] = None
    lead_id: Optional[str] = None
    members: List[TeamMemberOut] = []
    is_active: bool
    auto_assign: bool
    ticket_count: int
    open_ticket_count: int
    created_at: datetime
    updated_at: datetime


class TeamCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: Optional[str] = None
    color: Optional[str] = None
    member_ids: List[str] = Field(default_factory=list)
    lead_id: Optional[str] = None
    auto_assign: bool = False


class TeamUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None
    lead_id: Optional[str] = None
    auto_assign: Optional[bool] = None
    is_active: Optional[bool] = None


class AddTeamMemberRequest(BaseModel):
    user_id: str


# ─── SLA Policies ─────────────────────────────────────────────────────────────

class EscalationRuleRequest(BaseModel):
    trigger_percent: int = Field(ge=1, le=100)
    action: str
    notify_agent_ids: List[str] = Field(default_factory=list)
    notify_supervisor_ids: List[str] = Field(default_factory=list)
    raise_priority_to: Optional[str] = None


class SlaPolicyOut(BaseModel):
    id: str
    tenant_id: str
    name: str
    description: Optional[str] = None
    is_default: bool
    is_active: bool
    priority: str
    first_response_hours: float
    resolution_hours: float
    use_business_hours: bool
    escalation_rules: List[dict] = []
    conditions: List[dict] = []
    created_at: datetime
    updated_at: datetime


class SlaPolicyCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: Optional[str] = None
    priority: str
    first_response_hours: float = Field(gt=0)
    resolution_hours: float = Field(gt=0)
    use_business_hours: bool = True
    is_default: bool = False
    escalation_rules: List[EscalationRuleRequest] = Field(default_factory=list)
    conditions: List[dict] = Field(default_factory=list)


class SlaPolicyUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    first_response_hours: Optional[float] = Field(None, gt=0)
    resolution_hours: Optional[float] = Field(None, gt=0)
    use_business_hours: Optional[bool] = None
    is_default: Optional[bool] = None
    is_active: Optional[bool] = None
    escalation_rules: Optional[List[dict]] = None
    conditions: Optional[List[dict]] = None


# ─── Tenant Settings ──────────────────────────────────────────────────────────

class TenantSettingsUpdateRequest(BaseModel):
    # ── Top-level Tenant document fields ──────────────────────────────────────
    name: Optional[str] = Field(None, min_length=2, max_length=200)
    support_email: Optional[EmailStr] = None
    primary_color: Optional[str] = None
    custom_domain: Optional[str] = None
    logo_url: Optional[str] = None
    # ── Nested settings dict fields ───────────────────────────────────────────
    timezone: Optional[str] = None
    default_language: Optional[str] = None
    allow_customer_portal: Optional[bool] = None
    require_mfa: Optional[bool] = None
    enable_csat: Optional[bool] = None
    csat_delay_hours: Optional[int] = None
    enable_sla: Optional[bool] = None
    categories: Optional[List[str]] = None
    email_notifications: Optional[bool] = None
    webhooks_enabled: Optional[bool] = None
    auto_close_after_days: Optional[int] = None
    retention_days: Optional[int] = None


# ─── Webhooks ─────────────────────────────────────────────────────────────────

class WebhookOut(BaseModel):
    id: str
    tenant_id: str
    url: str
    events: List[str]
    is_active: bool
    description: Optional[str] = None
    last_delivered_at: Optional[datetime] = None
    last_delivery_status: Optional[int] = None
    failure_count: int
    created_at: datetime
    updated_at: datetime


class WebhookCreateRequest(BaseModel):
    url: str = Field(min_length=10)
    events: List[str] = Field(min_length=1)
    description: Optional[str] = None


class WebhookUpdateRequest(BaseModel):
    url: Optional[str] = None
    events: Optional[List[str]] = None
    is_active: Optional[bool] = None
    description: Optional[str] = None


class WebhookDeliveryOut(BaseModel):
    id: str
    webhook_id: str
    event: str
    response_status: Optional[int] = None
    success: bool
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    attempt: int
    delivered_at: datetime
