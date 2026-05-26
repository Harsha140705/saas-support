"""Tenant isolation regression tests."""
from __future__ import annotations

import pytest
from httpx import AsyncClient

from tests.conftest import login, register_tenant


@pytest.mark.asyncio
async def test_cannot_access_other_tenant_via_header(client: AsyncClient) -> None:
    data_a = await register_tenant(client, slug="tenant-a", email="a@tenant-a.test")
    data_b = await register_tenant(client, slug="tenant-b", email="b@tenant-b.test")

    tokens_a = await login(client, tenant_slug="tenant-a", email="a@tenant-a.test")
    tenant_b_id = data_b["user"]["tenant_id"]

    res = await client.get(
        "/api/v1/tickets",
        headers={
            "Authorization": f"Bearer {tokens_a['access_token']}",
            "X-Tenant-ID": tenant_b_id,
        },
    )
    assert res.status_code == 403


@pytest.mark.asyncio
async def test_own_tenant_access_succeeds(client: AsyncClient) -> None:
    data = await register_tenant(client, slug="own-tenant", email="user@own.test")
    tokens = await login(client, tenant_slug="own-tenant", email="user@own.test")
    tenant_id = data["user"]["tenant_id"]

    res = await client.get(
        "/api/v1/tickets",
        headers={
            "Authorization": f"Bearer {tokens['access_token']}",
            "X-Tenant-ID": tenant_id,
        },
    )
    assert res.status_code == 200
