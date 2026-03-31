"""Comment Beanie document model."""
from __future__ import annotations

from datetime import datetime
from typing import Dict, List, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field


class CommentReaction(dict):
    emoji: str
    count: int
    by: List[str]  # user IDs


class Comment(Document):
    ticket_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    author_id: PydanticObjectId
    author: dict = Field(default_factory=dict)  # UserSummaryEmbed
    body: str  # rich HTML
    body_plain: str = ""  # stripped plain text
    is_internal: bool = False
    attachments: List[dict] = Field(default_factory=list)
    mentions: List[str] = Field(default_factory=list)  # user IDs mentioned
    is_edited: bool = False
    edited_at: Optional[datetime] = None
    parent_id: Optional[PydanticObjectId] = None
    reactions: List[dict] = Field(default_factory=list)  # CommentReaction[]
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "comments"
        indexes = [
            [("ticket_id", 1), ("created_at", 1)],
            [("tenant_id", 1), ("ticket_id", 1)],
            "author_id",
            "mentions",
        ]
