"""
FastAPI dependency injection: current user, role guards, tenant context.
"""
from __future__ import annotations

from typing import Annotated, Optional

import jwt as pyjwt
from fastapi import Depends, Header, HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.security import decode_token
from app.models.user import User, UserRole, UserStatus
from app.models.tenant import Tenant, TenantStatus

bearer_scheme = HTTPBearer(auto_error=False)


# ─── Token extraction ─────────────────────────────────────────────────────────

async def get_token_payload(
    credentials: Annotated[Optional[HTTPAuthorizationCredentials], Security(bearer_scheme)],
) -> dict:
    """Extract and validate the JWT payload from the Authorization header."""
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header missing",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_token(credentials.credentials)
        if payload.get("type") != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type",
            )
        return payload
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except pyjwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
            headers={"WWW-Authenticate": "Bearer"},
        )


# ─── Current user ─────────────────────────────────────────────────────────────

async def get_current_user(
    payload: Annotated[dict, Depends(get_token_payload)],
) -> User:
    """Resolve the current authenticated user from DB."""
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")

    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    if user.status != UserStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"User account is {user.status.value}",
        )
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


# ─── Tenant context ───────────────────────────────────────────────────────────

async def get_tenant_context(
    current_user: CurrentUser,
    payload: Annotated[dict, Depends(get_token_payload)],
    x_tenant_id: Annotated[Optional[str], Header(alias="X-Tenant-ID")] = None,
) -> Tenant:
    """
    Resolve tenant from JWT. Super-admins may override via X-Tenant-ID.
    All other users must match their account tenant (header cannot bypass JWT).
    """
    jwt_tenant_id = payload.get("tenant_id") or str(current_user.tenant_id)

    if current_user.role == UserRole.SUPER_ADMIN and x_tenant_id:
        tenant_id = x_tenant_id
    else:
        tenant_id = jwt_tenant_id
        if x_tenant_id and str(x_tenant_id) != str(tenant_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="X-Tenant-ID does not match your account tenant",
            )

    if current_user.role != UserRole.SUPER_ADMIN and str(current_user.tenant_id) != str(tenant_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this tenant",
        )

    tenant = await Tenant.get(tenant_id)
    if not tenant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tenant not found")
    if tenant.status != TenantStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tenant account is suspended or inactive",
        )
    return tenant


CurrentTenant = Annotated[Tenant, Depends(get_tenant_context)]


# ─── Role guards ──────────────────────────────────────────────────────────────

ROLE_HIERARCHY = {
    UserRole.CUSTOMER: 0,
    UserRole.AGENT: 1,
    UserRole.SUPERVISOR: 2,
    UserRole.ADMIN: 3,
    UserRole.SUPER_ADMIN: 4,
}


def require_role(minimum_role: UserRole):
    """
    Dependency factory that enforces minimum role.
    Usage: Depends(require_role(UserRole.AGENT))
    """
    async def _check(current_user: CurrentUser) -> User:
        user_level = ROLE_HIERARCHY.get(current_user.role, -1)
        required_level = ROLE_HIERARCHY.get(minimum_role, 999)
        if user_level < required_level:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Required: {minimum_role.value}",
            )
        return current_user

    return Depends(_check)


# ─── Tenant membership guard ──────────────────────────────────────────────────

async def verify_tenant_membership(
    current_user: CurrentUser,
    tenant: CurrentTenant,
) -> User:
    """Ensure the current user belongs to the requested tenant."""
    if str(current_user.tenant_id) != str(tenant.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this tenant",
        )
    return current_user


TenantMember = Annotated[User, Depends(verify_tenant_membership)]


# ─── Composite shorthand dependencies ────────────────────────────────────────

def require_agent():
    return require_role(UserRole.AGENT)


def require_supervisor():
    return require_role(UserRole.SUPERVISOR)


def require_admin():
    return require_role(UserRole.ADMIN)


def require_super_admin():
    return require_role(UserRole.SUPER_ADMIN)
