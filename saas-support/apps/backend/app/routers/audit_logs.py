"""
Audit Log router.
"""
from typing import Any, Dict

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import CurrentTenant, require_admin
from app.models.audit_log import AuditLog

router = APIRouter()


@router.get("", dependencies=[Depends(require_admin())])
async def list_audit_logs(
    tenant: CurrentTenant,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    user_id: str | None = None,
    action: str | None = None,
) -> Dict[str, Any]:
    """Retrieve audit logs for the current tenant (Admin only)."""
    from beanie.operators import RegEx
    from bson import ObjectId

    query = AuditLog.find(AuditLog.tenant_id == tenant.id)
    
    if user_id and ObjectId.is_valid(user_id):
        query = query.find(AuditLog.user_id == ObjectId(user_id))
        
    if action:
        # Case insensitive regex match
        query = query.find(RegEx(AuditLog.action, action, "i"))
        
    total_count = await query.count()
    logs = await query.sort(-AuditLog.created_at).skip(skip).limit(limit).to_list()

    return {
        "success": True,
        "data": logs,
        "metadata": {
            "total": total_count,
            "skip": skip,
            "limit": limit,
        },
    }
