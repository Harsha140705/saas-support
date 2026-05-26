"""Analytics Export Beanie document model."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field


class AnalyticsExport(Document):
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    user_id: PydanticObjectId
    status: str = "pending"  # pending, processing, done, failed
    download_url: Optional[str] = None
    csv_content: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None

    class Settings:
        name = "analytics_exports"
        indexes = [
            "tenant_id",
            "user_id",
        ]
