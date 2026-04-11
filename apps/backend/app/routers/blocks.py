"""
Blocks router — multi-block / division management for tenants.

Two router groups:
    blocks_router      → /api/v1/admin/blocks/*       tenant-scoped CRUD (admin+)
    super_blocks_router → /api/v1/super/tenants/*      super-admin cross-tenant management

Block data is embedded inside the Tenant document as a List[Block].
All writes use $set and array filters for atomic in-place updates.
"""
from __future__ import annotations

import logging
from datetime import datetime

from fastapi import APIRouter, HTTPException, status

from app.core.dependencies import CurrentTenant, CurrentUser, require_admin, require_super_admin
from app.models.tenant import Block, Tenant
from app.schemas.blocks import BlockCreate, BlockUpdate, BulkBlockCreate
from app.schemas.common import ok

logger = logging.getLogger(__name__)


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _block_out(b: Block) -> dict:
    return {
        "id":            b.id,
        "name":          b.name,
        "description":   b.description,
        "contact_email": b.contact_email,
        "manager_name":  b.manager_name,
        "unit_count":    b.unit_count,
        "floor_count":   b.floor_count,
        "is_active":     b.is_active,
        "tags":          b.tags,
        "custom_fields": b.custom_fields,
        "created_at":    b.created_at.isoformat(),
        "updated_at":    b.updated_at.isoformat(),
    }


def _find_block(tenant: Tenant, block_id: str) -> Block:
    for b in tenant.blocks:
        if b.id == block_id:
            return b
    raise HTTPException(status_code=404, detail=f"Block {block_id!r} not found")


# ─── Tenant-scoped block CRUD ─────────────────────────────────────────────────

blocks_router = APIRouter(prefix="/blocks", dependencies=[require_admin()])


@blocks_router.get("")
async def list_blocks(tenant: CurrentTenant) -> dict:
    """List all blocks for the current tenant."""
    return ok([_block_out(b) for b in tenant.blocks])


@blocks_router.post("", status_code=status.HTTP_201_CREATED)
async def create_block(body: BlockCreate, tenant: CurrentTenant) -> dict:
    """Create a new block and append it to the tenant."""
    block = Block(**body.model_dump())
    tenant.blocks.append(block)
    tenant.updated_at = datetime.utcnow()
    await tenant.save()
    logger.info("Block %r created in tenant %s", block.name, tenant.slug)
    return ok(_block_out(block))


@blocks_router.post("/bulk", status_code=status.HTTP_201_CREATED)
async def bulk_create_blocks(body: BulkBlockCreate, tenant: CurrentTenant) -> dict:
    """
    Create multiple blocks in one request — designed for onboarding/import flows.
    Existing blocks are preserved; only new ones are appended.
    """
    new_blocks = [Block(**b.model_dump()) for b in body.blocks]
    tenant.blocks.extend(new_blocks)
    tenant.updated_at = datetime.utcnow()
    await tenant.save()
    logger.info("Bulk-created %d blocks in tenant %s", len(new_blocks), tenant.slug)
    return ok({
        "created": len(new_blocks),
        "total":   len(tenant.blocks),
        "blocks":  [_block_out(b) for b in new_blocks],
    })


@blocks_router.get("/{block_id}")
async def get_block(block_id: str, tenant: CurrentTenant) -> dict:
    return ok(_block_out(_find_block(tenant, block_id)))


@blocks_router.patch("/{block_id}")
async def update_block(block_id: str, body: BlockUpdate, tenant: CurrentTenant) -> dict:
    """Partial update — only supplied fields are changed."""
    block = _find_block(tenant, block_id)
    updates = body.model_dump(exclude_none=True)
    for field, value in updates.items():
        setattr(block, field, value)
    block.updated_at = datetime.utcnow()
    tenant.updated_at = datetime.utcnow()
    await tenant.save()
    return ok(_block_out(block))


@blocks_router.delete("/{block_id}", status_code=status.HTTP_200_OK)
async def delete_block(block_id: str, tenant: CurrentTenant, current_user: CurrentUser) -> dict:
    """Remove a block from the tenant. Irreversible."""
    _find_block(tenant, block_id)  # 404 guard
    before = len(tenant.blocks)
    tenant.blocks = [b for b in tenant.blocks if b.id != block_id]
    tenant.updated_at = datetime.utcnow()
    await tenant.save()
    logger.info(
        "Block %s deleted from tenant %s by user %s",
        block_id, tenant.slug, current_user.email,
    )
    return ok({"deleted": before - len(tenant.blocks), "remaining": len(tenant.blocks)})


# ─── Super-admin cross-tenant block management ────────────────────────────────

super_blocks_router = APIRouter(prefix="/super/tenants", dependencies=[require_super_admin()])


def _tenant_summary_out(tenant: Tenant) -> dict:
    return {
        "id":          str(tenant.id),
        "slug":        tenant.slug,
        "name":        tenant.name,
        "plan":        tenant.plan.value,
        "status":      tenant.status.value,
        "block_count": len(tenant.blocks),
        "blocks":      [_block_out(b) for b in tenant.blocks],
        "created_at":  tenant.created_at.isoformat(),
    }


@super_blocks_router.get("")
async def super_list_tenants() -> dict:
    """List all tenants with their block counts (Super Admin only)."""
    tenants = await Tenant.find_all().to_list()
    return ok([_tenant_summary_out(t) for t in tenants])


@super_blocks_router.get("/{tenant_id}")
async def super_get_tenant(tenant_id: str) -> dict:
    """Get a specific tenant with full block details (Super Admin only)."""
    tenant = await Tenant.get(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return ok(_tenant_summary_out(tenant))


@super_blocks_router.post("/{tenant_id}/blocks", status_code=status.HTTP_201_CREATED)
async def super_create_block(tenant_id: str, body: BlockCreate) -> dict:
    """Add a block to any tenant (Super Admin only)."""
    tenant = await Tenant.get(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    block = Block(**body.model_dump())
    tenant.blocks.append(block)
    tenant.updated_at = datetime.utcnow()
    await tenant.save()
    return ok(_block_out(block))


@super_blocks_router.patch("/{tenant_id}/blocks/{block_id}")
async def super_update_block(tenant_id: str, block_id: str, body: BlockUpdate) -> dict:
    """Update any tenant's block (Super Admin only)."""
    tenant = await Tenant.get(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    block = _find_block(tenant, block_id)
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(block, field, value)
    block.updated_at = datetime.utcnow()
    tenant.updated_at = datetime.utcnow()
    await tenant.save()
    return ok(_block_out(block))


@super_blocks_router.delete("/{tenant_id}/blocks/{block_id}")
async def super_delete_block(tenant_id: str, block_id: str) -> dict:
    """Delete any tenant's block (Super Admin only)."""
    tenant = await Tenant.get(tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    _find_block(tenant, block_id)  # 404 guard
    tenant.blocks = [b for b in tenant.blocks if b.id != block_id]
    tenant.updated_at = datetime.utcnow()
    await tenant.save()
    return ok({"deleted": True})
