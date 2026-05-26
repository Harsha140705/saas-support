"""Pytest fixtures for API integration tests."""
from __future__ import annotations

import os
from collections.abc import AsyncGenerator, Generator
from typing import Any

import pytest
from httpx import ASGITransport, AsyncClient

# Use a dedicated test database before settings load
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("MONGODB_URL", "mongodb://localhost:27017/saas_support_test")
os.environ.setdefault("DATABASE_NAME", "saas_support_test")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key")
os.environ.setdefault("JWT_ALGORITHM", "HS256")
os.environ.setdefault("REDIS_URL", "redis://localhost:6379/15")

from app.core.config import get_settings

get_settings.cache_clear()

from app.db.init import init_database
from app.main import create_app
from app.models.user import User


@pytest.fixture(scope="session")
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture(scope="session", autouse=True)
async def _init_db() -> AsyncGenerator[None, None]:
    await init_database()
    yield


@pytest.fixture(autouse=True)
async def _clean_db() -> AsyncGenerator[None, None]:
    """Drop all collections between tests."""
    from app.models.tenant import Tenant
    from app.models.user import User as UserModel
    from app.models.ticket import Ticket

    for model in (UserModel, Ticket, Tenant):
        await model.get_motor_collection().delete_many({})
    yield


@pytest.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    app = create_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


async def register_tenant(
    client: AsyncClient,
    *,
    slug: str,
    email: str,
    name: str = "Test User",
) -> dict[str, Any]:
    """Register a tenant and mark email verified for login tests."""
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "tenant_name": f"Tenant {slug}",
            "tenant_slug": slug,
            "name": name,
            "email": email,
            "password": "Password1",
            "support_email": email,
        },
    )
    assert res.status_code == 201, res.text
    body = res.json()
    user_id = body["data"]["user"]["id"]
    user = await User.get(user_id)
    assert user is not None
    user.email_verified = True
    await user.save()
    return body["data"]


async def login(
    client: AsyncClient,
    *,
    tenant_slug: str,
    email: str,
    password: str = "Password1",
) -> dict[str, Any]:
    res = await client.post(
        "/api/v1/auth/login",
        json={"tenant_slug": tenant_slug, "email": email, "password": password},
    )
    assert res.status_code == 200, res.text
    return res.json()["data"]
