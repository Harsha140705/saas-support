"""Tenant Beanie document model."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import List, Optional
from uuid import uuid4

from beanie import Document, Indexed
from pydantic import BaseModel, EmailStr, Field


class TenantPlan(str, Enum):
    FREE = "free"
    STARTER = "starter"
    GROWTH = "growth"
    ENTERPRISE = "enterprise"


class TenantStatus(str, Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"
    TRIAL = "trial"
    CANCELLED = "cancelled"


class DaySchedule(dict):
    is_open: bool
    start: str  # "09:00"
    end: str    # "17:00"


class BusinessHoursConfig(dict):
    enabled: bool
    timezone: str
    monday: dict
    tuesday: dict
    wednesday: dict
    thursday: dict
    friday: dict
    saturday: dict
    sunday: dict
    holidays: List[dict]


class Block(BaseModel):
    """Organisational block / division embedded in the Tenant document."""
    id: str = Field(default_factory=lambda: str(uuid4()))
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = None
    contact_email: Optional[str] = None
    manager_name: Optional[str] = None
    unit_count: Optional[int] = None       # apartments / desks / seats
    floor_count: Optional[int] = None      # floors in the block
    is_active: bool = True
    tags: List[str] = Field(default_factory=list)
    custom_fields: dict = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Tenant(Document):
    slug: Indexed(str, unique=True)  # type: ignore[valid-type]
    name: str
    plan: TenantPlan = TenantPlan.FREE
    status: TenantStatus = TenantStatus.TRIAL
    custom_domain: Optional[str] = None
    logo_url: Optional[str] = None
    primary_color: Optional[str] = None
    support_email: EmailStr
    settings: dict = Field(default_factory=dict)
    # ── Stripe billing fields ────────────────────────────────────────────
    stripe_customer_id: Optional[str] = None
    stripe_subscription_id: Optional[str] = None
    stripe_subscription_status: Optional[str] = None   # active|past_due|canceled|trialing
    billing_email: Optional[str] = None
    current_period_end: Optional[datetime] = None
    cancel_at_period_end: bool = False
    # ── Trial ─────────────────────────────────────────────────────────────
    trial_ends_at: Optional[datetime] = None
    # ── Multi-block / divisions ─────────────────────────────────────────────
    blocks: List[Block] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "tenants"
        indexes = [
            "slug",
            "status",
            "plan",
        ]
