"""Comment Pydantic v2 schemas."""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class CommentReactionOut(BaseModel):
    emoji: str
    count: int
    by: List[str]


class CommentOut(BaseModel):
    id: str
    ticket_id: str
    tenant_id: str
    author: dict
    body: str
    body_plain: str
    is_internal: bool
    attachments: List[dict] = []
    mentions: List[str] = []
    is_edited: bool = False
    edited_at: Optional[datetime] = None
    parent_id: Optional[str] = None
    reactions: List[CommentReactionOut] = []
    created_at: datetime
    updated_at: datetime


class CommentCreateRequest(BaseModel):
    body: str = Field(min_length=1)
    is_internal: bool = False
    attachment_ids: List[str] = Field(default_factory=list)
    mentions: List[str] = Field(default_factory=list)
    parent_id: Optional[str] = None


class CommentUpdateRequest(BaseModel):
    body: str = Field(min_length=1)


class ReactionRequest(BaseModel):
    emoji: str = Field(min_length=1, max_length=10)
