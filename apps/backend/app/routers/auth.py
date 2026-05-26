"""Auth router — 8 endpoints including MFA."""
from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import settings
from app.core.dependencies import CurrentUser
from app.core.security import (
    create_access_token,
    create_email_verification_token,
    create_password_reset_token,
    create_refresh_token,
    create_secure_token,
    decode_email_verification_token,
    decode_password_reset_token,
    decode_token,
    generate_totp_secret,
    get_totp_provisioning_uri,
    hash_password,
    verify_password,
    verify_totp,
)
from app.models.tenant import Tenant
from app.models.user import User, UserRole, UserStatus
from app.schemas.auth import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    LoginResponse,
    MfaEnableRequest,
    MfaSetupResponse,
    MfaVerifyRequest,
    RefreshTokenRequest,
    RefreshTokenResponse,
    RegisterRequest,
    ResetPasswordRequest,
    UserOut,
    VerifyEmailRequest,
)
from app.schemas.common import ok
from app.services.email_service import email_service
from app.services.notification_service import notification_service

router = APIRouter()


def _user_to_out(user: User) -> UserOut:
    """Serialize a User document to UserOut schema."""
    return UserOut(
        id=str(user.id),
        tenant_id=str(user.tenant_id),
        email=user.email,
        name=user.name,
        role=user.role.value,
        status=user.status.value,
        avatar_url=user.avatar_url,
        phone=user.phone,
        timezone=user.timezone,
        language=user.language,
        team_ids=[str(t) for t in user.team_ids],
        is_online=user.is_online,
        mfa_enabled=user.mfa_enabled,
        email_verified=user.email_verified,
        notification_preferences=user.notification_preferences,
        last_login_at=user.last_login_at,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


# ─── POST /auth/register ─────────────────────────────────────────────────────

@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(body: RegisterRequest) -> dict:
    """Register a new tenant + owner admin account."""
    # Check if slug is taken
    existing_tenant = await Tenant.find_one(Tenant.slug == body.tenant_slug)
    if existing_tenant:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Tenant slug is already taken",
        )

    # Create tenant
    tenant = Tenant(
        slug=body.tenant_slug,
        name=body.tenant_name,
        support_email=body.support_email,
        settings={
            "timezone": "UTC",
            "default_language": "en",
            "allow_customer_portal": True,
            "require_mfa": False,
            "max_agents": 5,
            "max_tickets_per_month": 500,
            "enable_csat": True,
            "csat_delay_hours": 24,
            "enable_sla": True,
            "categories": ["Technical", "Billing", "General"],
            "email_notifications": True,
            "webhooks_enabled": False,
            "auto_close_after_days": 7,
            "retention_days": 365,
        },
    )
    await tenant.insert()

    # Check if email is already taken
    existing_user = await User.find_one(User.email == body.email)
    if existing_user:
        await tenant.delete()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    # Create owner admin user
    user = User(
        tenant_id=tenant.id,
        email=body.email,
        name=body.name,
        password_hash=hash_password(body.password),
        role=UserRole.ADMIN,
        status=UserStatus.ACTIVE,
        email_verified=False,
    )
    await user.insert()

    verification_token = create_email_verification_token(str(user.id), body.email)
    user.email_verification_token = verification_token
    await user.save()

    # Send welcome + verification email
    await email_service.send_welcome_email(
        to_email=body.email,
        user_name=body.name,
        tenant_name=body.tenant_name,
        verification_token=verification_token,
    )

    access_token, expires_at = create_access_token(
        str(user.id), str(tenant.id), user.role.value
    )
    refresh_token, _ = create_refresh_token(str(user.id), str(tenant.id))

    return ok(
        {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_at": expires_at.isoformat(),
            "user": _user_to_out(user).model_dump(),
            "requires_mfa": False,
        },
        message="Account created successfully",
    )


# ─── POST /auth/login ─────────────────────────────────────────────────────────

@router.post("/login")
async def login(body: LoginRequest) -> dict:
    """Authenticate with email + password. Returns JWT or MFA challenge."""
    # Resolve tenant
    tenant = await Tenant.find_one(Tenant.slug == body.tenant_slug)
    if not tenant:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    # Find user in this tenant
    user = await User.find_one(
        User.email == body.email,
        User.tenant_id == tenant.id,
    )
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    if user.status == UserStatus.SUSPENDED:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is suspended")
    if user.status == UserStatus.INACTIVE:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive")
    if not user.email_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email before logging in",
        )

    # MFA check
    if user.mfa_enabled:
        # Issue a short-lived MFA token
        mfa_token = create_secure_token(32)
        # Store mfa_token temporarily (in a real implementation, use Redis)
        # For now we embed user_id + tenant_id in a JWT with type=mfa
        import jwt
        from datetime import timedelta
        mfa_jwt = jwt.encode(
            {
                "sub": str(user.id),
                "tenant_id": str(tenant.id),
                "type": "mfa",
                "exp": datetime.now(tz=timezone.utc) + timedelta(minutes=settings.MFA_TOKEN_EXPIRE_MINUTES),
            },
            settings.JWT_SECRET_KEY,
            algorithm="HS256",
        )
        return ok({
            "requires_mfa": True,
            "mfa_token": mfa_jwt,
            "access_token": None,
            "refresh_token": None,
        })

    # Update last login and issue tokens
    user.last_login_at = datetime.utcnow()
    user.status = UserStatus.ACTIVE
    await user.save()

    access_token, expires_at = create_access_token(
        str(user.id), str(tenant.id), user.role.value
    )
    refresh_token, _ = create_refresh_token(str(user.id), str(tenant.id))

    return ok({
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_at": expires_at.isoformat(),
        "user": _user_to_out(user).model_dump(),
        "requires_mfa": False,
    })


# ─── POST /auth/mfa/verify ────────────────────────────────────────────────────

@router.post("/mfa/verify")
async def verify_mfa(body: MfaVerifyRequest) -> dict:
    """Verify TOTP code and issue full access + refresh tokens."""
    import jwt
    try:
        payload = jwt.decode(body.mfa_token, settings.JWT_SECRET_KEY, algorithms=["HS256"])
        if payload.get("type") != "mfa":
            raise ValueError("Invalid token type")
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid MFA session")

    user = await User.get(payload["sub"])
    if not user or not user.mfa_secret:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    if not verify_totp(user.mfa_secret, body.code):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid MFA code")

    user.last_login_at = datetime.utcnow()
    await user.save()

    tenant_id = payload["tenant_id"]
    access_token, expires_at = create_access_token(str(user.id), tenant_id, user.role.value)
    refresh_token, _ = create_refresh_token(str(user.id), tenant_id)

    return ok({
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_at": expires_at.isoformat(),
        "user": _user_to_out(user).model_dump(),
        "requires_mfa": False,
    })


# ─── POST /auth/refresh ───────────────────────────────────────────────────────

@router.post("/refresh")
async def refresh_access_token(body: RefreshTokenRequest) -> dict:
    """Exchange a refresh token for a new access token."""
    try:
        payload = decode_token(body.refresh_token)
        if payload.get("type") != "refresh":
            raise ValueError("Not a refresh token")
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    user = await User.get(payload["sub"])
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    access_token, expires_at = create_access_token(
        str(user.id), payload["tenant_id"], user.role.value
    )
    return ok({
        "access_token": access_token,
        "expires_at": expires_at.isoformat(),
    })


# ─── POST /auth/logout ────────────────────────────────────────────────────────

@router.post("/logout")
async def logout(current_user: CurrentUser) -> dict:
    """Logout — mark user offline. Token invalidation handled client-side."""
    current_user.is_online = False
    current_user.last_seen_at = datetime.utcnow()
    await current_user.save()
    return ok(None, message="Logged out successfully")


# ─── POST /auth/forgot-password ──────────────────────────────────────────────

@router.post("/forgot-password")
async def forgot_password(body: ForgotPasswordRequest) -> dict:
    """Send a password reset email if user exists."""
    tenant = await Tenant.find_one(Tenant.slug == body.tenant_slug)
    if not tenant:
        # Don't leak tenant existence
        return ok(None, message="If that email exists, a reset link has been sent")

    user = await User.find_one(User.email == body.email, User.tenant_id == tenant.id)
    if user:
        reset_token = create_password_reset_token(str(user.id), user.email)
        user.password_reset_token = reset_token
        user.password_reset_expires_at = datetime.utcnow() + timedelta(minutes=15)
        await user.save()
        await email_service.send_password_reset_email(
            to_email=user.email,
            user_name=user.name,
            reset_token=reset_token,
        )

    return ok(None, message="If that email exists, a reset link has been sent")


# ─── POST /auth/reset-password ───────────────────────────────────────────────

@router.post("/reset-password")
async def reset_password(body: ResetPasswordRequest) -> dict:
    """Reset password using the token from the email."""
    try:
        payload = decode_password_reset_token(body.token)
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")

    user = await User.get(payload["sub"])
    if not user or user.password_reset_token != body.token:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")
    if user.password_reset_expires_at and user.password_reset_expires_at < datetime.utcnow():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")

    user.password_hash = hash_password(body.new_password)
    user.password_reset_token = None
    user.password_reset_expires_at = None
    user.updated_at = datetime.utcnow()
    await user.save()

    return ok(None, message="Password reset successfully")


# ─── POST /auth/mfa/setup ─────────────────────────────────────────────────────

@router.post("/mfa/setup")
async def setup_mfa(current_user: CurrentUser) -> dict:
    """Generate a TOTP secret and provisioning URI for MFA setup."""
    secret = generate_totp_secret()
    provisioning_uri = get_totp_provisioning_uri(secret, current_user.email)

    # Store the secret temporarily until confirmed
    current_user.mfa_secret = secret
    await current_user.save()

    import urllib.parse
    encoded_uri = urllib.parse.quote(provisioning_uri)
    return ok({
        "secret": secret,
        "provisioning_uri": provisioning_uri,
        "qr_code_url": f"https://chart.googleapis.com/chart?chs=200x200&chld=M|0&cht=qr&chl={encoded_uri}",
    })


# ─── POST /auth/mfa/enable ────────────────────────────────────────────────────

@router.post("/mfa/enable")
async def enable_mfa(body: MfaEnableRequest, current_user: CurrentUser) -> dict:
    """Confirm TOTP code and enable MFA on the account."""
    if not current_user.mfa_secret:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="MFA setup not initiated")

    if not verify_totp(current_user.mfa_secret, body.code):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid MFA code")

    current_user.mfa_enabled = True
    current_user.updated_at = datetime.utcnow()
    await current_user.save()

    return ok(None, message="MFA enabled successfully")


# ─── POST /auth/verify-email ──────────────────────────────────────────────────

@router.post("/verify-email")
async def verify_email(body: VerifyEmailRequest) -> dict:
    """Verify email address using the token from the welcome email."""
    try:
        payload = decode_email_verification_token(body.token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification token",
        )

    user = await User.get(payload["sub"])
    if not user or user.email_verification_token != body.token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification token",
        )

    user.email_verified = True
    user.email_verification_token = None
    user.updated_at = datetime.utcnow()
    await user.save()

    return ok(None, message="Email verified successfully")


# ─── POST /auth/change-password ─────────────────────────────────────────────

@router.post("/change-password")
async def change_password(body: ChangePasswordRequest, current_user: CurrentUser) -> dict:
    """Change password for the authenticated user."""
    if not verify_password(body.current_password, current_user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")

    current_user.password_hash = hash_password(body.new_password)
    current_user.updated_at = datetime.utcnow()
    await current_user.save()

    return ok(None, message="Password changed successfully")


# ─── POST /auth/mfa/disable ───────────────────────────────────────────────────

@router.post("/mfa/disable")
async def disable_mfa(body: MfaEnableRequest, current_user: CurrentUser) -> dict:
    """Disable MFA after confirming the current TOTP code."""
    if not current_user.mfa_enabled or not current_user.mfa_secret:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="MFA is not enabled")

    if not verify_totp(current_user.mfa_secret, body.code):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid MFA code")

    current_user.mfa_enabled = False
    current_user.mfa_secret = None
    current_user.updated_at = datetime.utcnow()
    await current_user.save()

    return ok(None, message="MFA disabled successfully")


# ─── GET /auth/me ─────────────────────────────────────────────────────────────

@router.get("/me")
async def get_me(current_user: CurrentUser) -> dict:
    """Get current user profile."""
    return ok(_user_to_out(current_user).model_dump())


# ─── PATCH /auth/me ───────────────────────────────────────────────────────────

@router.patch("/me")
async def update_me(body: dict, current_user: CurrentUser) -> dict:
    """Update own profile (name, avatar_url, timezone, language)."""
    allowed = {"name", "avatar_url", "timezone", "language", "phone"}
    for key, value in body.items():
        if key in allowed:
            setattr(current_user, key, value)
    current_user.updated_at = datetime.utcnow()
    await current_user.save()
    return ok(_user_to_out(current_user).model_dump())
