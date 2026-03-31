"""Audit Log Beanie document model."""
from datetime import datetime
from typing import Any, Dict, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field


class AuditLog(Document):
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    user_id: Optional[Indexed(PydanticObjectId)] = None  # type: ignore[valid-type]
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    details: Dict[str, Any] = Field(default_factory=dict)
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "audit_logs"
        indexes = [
            "tenant_id",
            "user_id",
            "action",
            "entity_type",
            "created_at",
            [("tenant_id", 1), ("created_at", -1)],
        ]
