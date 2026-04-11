"""Billing Pydantic schemas."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class CheckoutRequest(BaseModel):
    plan: str = Field(..., pattern="^(starter|growth|enterprise)$")
    success_url: Optional[str] = None
    cancel_url: Optional[str] = None


class SubscriptionInfo(BaseModel):
    plan: str
    status: str
    stripe_customer_id: Optional[str] = None
    stripe_subscription_id: Optional[str] = None
    stripe_subscription_status: Optional[str] = None
    current_period_end: Optional[str] = None
    cancel_at_period_end: bool = False
    trial_ends_at: Optional[str] = None
    stripe_configured: bool = False
