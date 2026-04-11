"""Pydantic schemas for block management endpoints."""
from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field


class BlockCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = None
    contact_email: Optional[str] = None
    manager_name: Optional[str] = None
    unit_count: Optional[int] = Field(None, ge=0, le=100_000)
    floor_count: Optional[int] = Field(None, ge=0, le=1_000)
    tags: List[str] = Field(default_factory=list)
    custom_fields: dict = Field(default_factory=dict)


class BlockUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    description: Optional[str] = None
    contact_email: Optional[str] = None
    manager_name: Optional[str] = None
    unit_count: Optional[int] = Field(None, ge=0, le=100_000)
    floor_count: Optional[int] = Field(None, ge=0, le=1_000)
    is_active: Optional[bool] = None
    tags: Optional[List[str]] = None
    custom_fields: Optional[dict] = None


class BulkBlockCreate(BaseModel):
    """Create multiple blocks in a single request (initial tenant setup)."""
    blocks: List[BlockCreate] = Field(..., min_length=1, max_length=50)
