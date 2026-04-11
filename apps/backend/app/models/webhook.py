"""Webhook Beanie document models."""
from __future__ import annotations

from datetime import datetime
from typing import Dict, List, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field


class WebhookEndpoint(Document):
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    url: str
    events: List[str]  # e.g. ["ticket.created", "ticket.resolved"]
    secret: str  # HMAC signing secret
    is_active: bool = True
    description: Optional[str] = None
    last_delivered_at: Optional[datetime] = None
    last_delivery_status: Optional[int] = None  # HTTP status
    failure_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "webhook_endpoints"
        indexes = [
            [("tenant_id", 1), ("is_active", 1)],
            "events",
        ]


class WebhookDelivery(Document):
    webhook_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    event: str
    payload: dict = Field(default_factory=dict)
    response_status: Optional[int] = None
    response_body: Optional[str] = None
    attempt: int = 1
    success: bool = False
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    delivered_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "webhook_deliveries"
        indexes = [
            [("webhook_id", 1), ("delivered_at", -1)],
            [("tenant_id", 1), ("delivered_at", -1)],
            "success",
        ]
