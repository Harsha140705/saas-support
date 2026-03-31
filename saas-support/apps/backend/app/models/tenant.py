"""Tenant Beanie document model."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import List, Optional

from beanie import Document, Indexed
from pydantic import EmailStr, Field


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


class TenantSettings(dict):
    timezone: str
    default_language: str
    allow_customer_portal: bool
    require_mfa: bool
    max_agents: int
    max_tickets_per_month: int
    enable_csat: bool
    csat_delay_hours: int
    enable_sla: bool
    categories: List[str]
    email_notifications: bool
    webhooks_enabled: bool
    auto_close_after_days: int
    retention_days: int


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
    stripe_customer_id: Optional[str] = None
    trial_ends_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "tenants"
        indexes = [
            "slug",
            "status",
            "plan",
        ]
