"""User Beanie document model."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional

from beanie import Document, Indexed, Link, PydanticObjectId
from pydantic import EmailStr, Field


class UserRole(str, Enum):
    SUPER_ADMIN = "super_admin"
    ADMIN = "admin"
    SUPERVISOR = "supervisor"
    AGENT = "agent"
    CUSTOMER = "customer"


class UserStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    INVITED = "invited"
    SUSPENDED = "suspended"


class NotificationPreferences(dict):
    pass


class User(Document):
    tenant_id: Indexed(PydanticObjectId)  # type: ignore[valid-type]
    email: Indexed(EmailStr)  # type: ignore[valid-type]
    name: str
    password_hash: str
    role: UserRole = UserRole.CUSTOMER
    status: UserStatus = UserStatus.INVITED
    avatar_url: Optional[str] = None
    phone: Optional[str] = None
    timezone: str = "UTC"
    language: str = "en"
    team_ids: List[PydanticObjectId] = Field(default_factory=list)
    is_online: bool = False
    last_seen_at: Optional[datetime] = None
    mfa_enabled: bool = False
    mfa_secret: Optional[str] = None  # Encrypted TOTP secret
    email_verified: bool = False
    email_verification_token: Optional[str] = None
    password_reset_token: Optional[str] = None
    password_reset_expires_at: Optional[datetime] = None
    notification_preferences: dict = Field(default_factory=dict)
    metadata: Dict[str, str] = Field(default_factory=dict)
    invited_by: Optional[PydanticObjectId] = None
    invited_at: Optional[datetime] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "users"
        indexes = [
            "tenant_id",
            "email",
            [("tenant_id", 1), ("email", 1)],
            [("tenant_id", 1), ("role", 1)],
            [("tenant_id", 1), ("status", 1)],
            "team_ids",
        ]
