"""SlaPolicy Beanie document model."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field


class EscalationAction(str, Enum):
    NOTIFY = "notify"
    RAISE_PRIORITY = "raise_priority"
    REASSIGN = "reassign"
    NOTIFY_AND_RAISE = "notify_and_raise"


class EscalationRule(dict):
    id: str
    trigger_percent: int
    action: str
    notify_agent_ids: List[str]
    notify_supervisor_ids: List[str]
    raise_priority_to: Optional[str]


class SlaCondition(dict):
    field: str
    operator: str
    value: object


class SlaPolicy(Document):
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    name: str
    description: Optional[str] = None
    is_default: bool = False
    is_active: bool = True
    priority: str  # TicketPriority value
    first_response_hours: float
    resolution_hours: float
    use_business_hours: bool = True
    escalation_rules: List[dict] = Field(default_factory=list)
    conditions: List[dict] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "sla_policies"
        indexes = [
            [("tenant_id", 1), ("priority", 1)],
            [("tenant_id", 1), ("is_active", 1)],
            [("tenant_id", 1), ("is_default", 1)],
        ]
