"""Authentication flow tests."""
from __future__ import annotations

import pytest
from httpx import AsyncClient

from tests.conftest import login, register_tenant


@pytest.mark.asyncio
async def test_register_and_login(client: AsyncClient) -> None:
    await register_tenant(client, slug="acme", email="admin@acme.test")
    tokens = await login(client, tenant_slug="acme", email="admin@acme.test")
    assert tokens["access_token"]
    assert tokens["refresh_token"]

    me = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["data"]["email"] == "admin@acme.test"


@pytest.mark.asyncio
async def test_login_rejects_unverified_email(client: AsyncClient) -> None:
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "tenant_name": "Unverified Co",
            "tenant_slug": "unverified",
            "name": "User",
            "email": "u@unverified.test",
            "password": "Password1",
            "support_email": "u@unverified.test",
        },
    )
    assert res.status_code == 201

    login_res = await client.post(
        "/api/v1/auth/login",
        json={"tenant_slug": "unverified", "email": "u@unverified.test", "password": "Password1"},
    )
    assert login_res.status_code == 403
