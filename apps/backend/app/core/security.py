"""
Security utilities: JWT RS256/HS256, bcrypt password hashing, TOTP MFA.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
import time
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import jwt
import pyotp

from app.core.config import settings


# ─── Password hashing ─────────────────────────────────────────────────────────

def hash_password(plain_password: str) -> str:
    """Hash a password using bcrypt."""
    salt = bcrypt.gensalt(rounds=settings.BCRYPT_ROUNDS)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its bcrypt hash."""
    return bcrypt.checkpw(
        plain_password.encode("utf-8"),
        hashed_password.encode("utf-8"),
    )


# ─── JWT ──────────────────────────────────────────────────────────────────────

def _get_encode_key() -> str | bytes:
    """Return the signing key for JWT encoding."""
    if settings.use_rs256 and settings.JWT_PRIVATE_KEY:
        # Replace escaped newlines for env var storage
        return settings.JWT_PRIVATE_KEY.replace("\\n", "\n")
    return settings.JWT_SECRET_KEY


def _get_decode_key() -> str | bytes:
    """Return the verification key for JWT decoding."""
    if settings.use_rs256 and settings.JWT_PUBLIC_KEY:
        return settings.JWT_PUBLIC_KEY.replace("\\n", "\n")
    return settings.JWT_SECRET_KEY


def _get_algorithm() -> str:
    return settings.JWT_ALGORITHM if settings.use_rs256 else "HS256"


def create_access_token(
    user_id: str,
    tenant_id: str,
    role: str,
    expires_delta: Optional[timedelta] = None,
) -> tuple[str, datetime]:
    """Create a JWT access token. Returns (token, expires_at)."""
    expires_delta = expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    expires_at = datetime.now(tz=timezone.utc) + expires_delta

    payload = {
        "sub": user_id,
        "tenant_id": tenant_id,
        "role": role,
        "type": "access",
        "iat": datetime.now(tz=timezone.utc),
        "exp": expires_at,
        "jti": secrets.token_hex(16),
    }

    token = jwt.encode(payload, _get_encode_key(), algorithm=_get_algorithm())
    return token, expires_at


def create_refresh_token(user_id: str, tenant_id: str) -> tuple[str, datetime]:
    """Create a JWT refresh token. Returns (token, expires_at)."""
    expires_at = datetime.now(tz=timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)

    payload = {
        "sub": user_id,
        "tenant_id": tenant_id,
        "type": "refresh",
        "iat": datetime.now(tz=timezone.utc),
        "exp": expires_at,
        "jti": secrets.token_hex(16),
    }

    token = jwt.encode(payload, _get_encode_key(), algorithm=_get_algorithm())
    return token, expires_at


def decode_token(token: str) -> dict:
    """
    Decode and verify a JWT token.
    Raises jwt.ExpiredSignatureError or jwt.InvalidTokenError on failure.
    """
    return jwt.decode(
        token,
        _get_decode_key(),
        algorithms=[_get_algorithm()],
        options={"verify_exp": True},
    )


def create_password_reset_token(user_id: str, email: str) -> str:
    """Create a short-lived password reset token (15 minutes)."""
    expires_at = datetime.now(tz=timezone.utc) + timedelta(minutes=15)
    payload = {
        "sub": user_id,
        "email": email,
        "type": "password_reset",
        "exp": expires_at,
        "jti": secrets.token_hex(16),
    }
    return jwt.encode(payload, _get_encode_key(), algorithm=_get_algorithm())


def decode_password_reset_token(token: str) -> dict:
    """Decode a password reset token."""
    payload = decode_token(token)
    if payload.get("type") != "password_reset":
        raise ValueError("Invalid token type")
    return payload


# ─── TOTP MFA ────────────────────────────────────────────────────────────────

def generate_totp_secret() -> str:
    """Generate a new TOTP secret for MFA enrollment."""
    return pyotp.random_base32()


def get_totp_provisioning_uri(secret: str, user_email: str) -> str:
    """Get a provisioning URI for QR code generation."""
    totp = pyotp.TOTP(secret)
    return totp.provisioning_uri(name=user_email, issuer_name=settings.MFA_ISSUER)


def verify_totp(secret: str, code: str) -> bool:
    """Verify a 6-digit TOTP code (allows 1 window drift)."""
    totp = pyotp.TOTP(secret)
    return totp.verify(code, valid_window=1)


# ─── Email verification token ────────────────────────────────────────────────

def create_email_verification_token(user_id: str, email: str) -> str:
    """Create a 24-hour email verification token."""
    expires_at = datetime.now(tz=timezone.utc) + timedelta(hours=24)
    payload = {
        "sub": user_id,
        "email": email,
        "type": "email_verification",
        "exp": expires_at,
    }
    return jwt.encode(payload, _get_encode_key(), algorithm=_get_algorithm())


def decode_email_verification_token(token: str) -> dict:
    """Decode an email verification token."""
    payload = decode_token(token)
    if payload.get("type") != "email_verification":
        raise ValueError("Invalid token type")
    return payload


# ─── CSRF / invite tokens ─────────────────────────────────────────────────────

def create_secure_token(length: int = 32) -> str:
    """Create a cryptographically secure URL-safe token."""
    return secrets.token_urlsafe(length)


def create_hmac_signature(payload: str, secret: str) -> str:
    """Create an HMAC-SHA256 signature for webhook payloads."""
    return hmac.new(
        secret.encode("utf-8"),
        payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def verify_hmac_signature(payload: str, signature: str, secret: str) -> bool:
    """Verify an HMAC-SHA256 signature."""
    expected = create_hmac_signature(payload, secret)
    return hmac.compare_digest(expected, signature)
