"""Team Beanie document model."""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field


class TeamMemberEmbed(dict):
    user_id: str
    name: str
    email: str
    avatar_url: Optional[str]
    role: str  # "lead" | "member"
    joined_at: datetime


class Team(Document):
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    name: str
    description: Optional[str] = None
    avatar_url: Optional[str] = None
    color: Optional[str] = None
    lead_id: Optional[PydanticObjectId] = None
    member_ids: List[PydanticObjectId] = Field(default_factory=list)
    members: List[dict] = Field(default_factory=list)  # TeamMemberEmbed[]
    is_active: bool = True
    auto_assign: bool = False
    round_robin_index: int = 0
    ticket_count: int = 0
    open_ticket_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "teams"
        indexes = [
            [("tenant_id", 1), ("is_active", 1)],
            "member_ids",
        ]
