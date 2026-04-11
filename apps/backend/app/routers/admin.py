"""Admin router — users, teams, SLA policies, settings, webhooks."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from beanie import PydanticObjectId
from fastapi import APIRouter, HTTPException, Query, status

from app.core.dependencies import CurrentTenant, CurrentUser, require_admin
from app.core.security import create_secure_token, hash_password
from app.models.notification import Notification
from app.models.sla_policy import SlaPolicy
from app.models.team import Team
from app.models.tenant import Tenant
from app.models.user import User, UserRole, UserStatus
from app.models.webhook import WebhookDelivery, WebhookEndpoint
from app.models.audit_log import AuditLog
from app.schemas.admin import (
    AddTeamMemberRequest,
    InviteUserRequest,
    SlaPolicyCreateRequest,
    SlaPolicyUpdateRequest,
    TeamCreateRequest,
    TeamUpdateRequest,
    TenantSettingsUpdateRequest,
    UpdateUserRequest,
    WebhookCreateRequest,
    WebhookUpdateRequest,
)
from app.schemas.common import ok, paginated
from app.services.email_service import email_service
from app.services.ticket_service import ticket_service

router = APIRouter(dependencies=[require_admin()])


# ─── Users ────────────────────────────────────────────────────────────────────

def _user_out(u: User) -> dict:
    return {
        "id": str(u.id),
        "tenant_id": str(u.tenant_id),
        "email": u.email,
        "name": u.name,
        "role": u.role.value,
        "status": u.status.value,
        "avatar_url": u.avatar_url,
        "team_ids": [str(t) for t in u.team_ids],
        "mfa_enabled": u.mfa_enabled,
        "email_verified": u.email_verified,
        "last_login_at": u.last_login_at.isoformat() if u.last_login_at else None,
        "created_at": u.created_at.isoformat(),
        "updated_at": u.updated_at.isoformat(),
    }


@router.get("/users")
async def list_users(
    tenant: CurrentTenant,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    role: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
) -> dict:
    query: dict = {"tenant_id": tenant.id}
    if role:
        query["role"] = role
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
        ]
    if is_active is not None:
        query["status"] = UserStatus.ACTIVE.value if is_active else {"$ne": UserStatus.ACTIVE.value}

    total = await User.find(query).count()
    users = await User.find(query).skip((page - 1) * page_size).limit(page_size).to_list()
    return paginated([_user_out(u) for u in users], page, page_size, total)


@router.post("/users/invite", status_code=status.HTTP_201_CREATED)
async def invite_user(body: InviteUserRequest, tenant: CurrentTenant, current_user: CurrentUser) -> dict:
    existing = await User.find_one({"email": body.email, "tenant_id": tenant.id})
    if existing:
        raise HTTPException(status_code=409, detail="User with this email already exists in this tenant")

    temp_password = create_secure_token(12)
    user = User(
        tenant_id=tenant.id,
        email=body.email,
        name=body.email.split("@")[0],
        password_hash=hash_password(temp_password),
        role=UserRole(body.role),
        status=UserStatus.INVITED,
        team_ids=[PydanticObjectId(t) for t in body.team_ids],
        invited_by=current_user.id,
        invited_at=datetime.utcnow(),
    )
    await user.insert()

    await email_service.send_invite_email(
        to_email=body.email,
        tenant_name=tenant.name,
        invited_by_name=current_user.name,
        temp_password=temp_password,
    )

    return ok({"invited": True, "user": _user_out(user)}, message="User invited")


@router.patch("/users/{user_id}")
async def update_user(user_id: str, body: UpdateUserRequest, tenant: CurrentTenant) -> dict:
    user = await User.get(user_id)
    if not user or str(user.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="User not found")

    if body.name is not None:
        user.name = body.name
    if body.role is not None:
        user.role = UserRole(body.role)
    if body.team_ids is not None:
        user.team_ids = [PydanticObjectId(t) for t in body.team_ids]
    if body.is_active is not None:
        user.status = UserStatus.ACTIVE if body.is_active else UserStatus.INACTIVE
    user.updated_at = datetime.utcnow()
    await user.save()
    return ok(_user_out(user))


@router.post("/users/{user_id}/deactivate")
async def deactivate_user(user_id: str, tenant: CurrentTenant) -> dict:
    user = await User.get(user_id)
    if not user or str(user.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="User not found")
    user.status = UserStatus.INACTIVE
    user.updated_at = datetime.utcnow()
    await user.save()
    return ok(_user_out(user))


# ─── Teams ────────────────────────────────────────────────────────────────────

def _team_out(t: Team) -> dict:
    return {
        "id": str(t.id),
        "tenant_id": str(t.tenant_id),
        "name": t.name,
        "description": t.description,
        "avatar_url": t.avatar_url,
        "color": t.color,
        "lead_id": str(t.lead_id) if t.lead_id else None,
        "members": t.members,
        "is_active": t.is_active,
        "auto_assign": t.auto_assign,
        "ticket_count": t.ticket_count,
        "open_ticket_count": t.open_ticket_count,
        "created_at": t.created_at.isoformat(),
        "updated_at": t.updated_at.isoformat(),
    }


@router.get("/teams")
async def list_teams(tenant: CurrentTenant) -> dict:
    teams = await Team.find({"tenant_id": tenant.id, "is_active": True}).to_list()
    return ok([_team_out(t) for t in teams])


@router.post("/teams", status_code=status.HTTP_201_CREATED)
async def create_team(body: TeamCreateRequest, tenant: CurrentTenant, current_user: CurrentUser) -> dict:
    # Resolve member embeds
    members = []
    for uid in body.member_ids:
        u = await User.get(uid)
        if u:
            members.append({
                "user_id": str(u.id), "name": u.name, "email": u.email,
                "avatar_url": u.avatar_url, "role": "member", "joined_at": datetime.utcnow().isoformat(),
            })

    team = Team(
        tenant_id=tenant.id,
        name=body.name,
        description=body.description,
        color=body.color,
        lead_id=PydanticObjectId(body.lead_id) if body.lead_id else None,
        member_ids=[PydanticObjectId(m) for m in body.member_ids],
        members=members,
        auto_assign=body.auto_assign,
    )
    await team.insert()
    return ok(_team_out(team), message="Team created")


@router.patch("/teams/{team_id}")
async def update_team(team_id: str, body: TeamUpdateRequest, tenant: CurrentTenant) -> dict:
    team = await Team.get(team_id)
    if not team or str(team.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="Team not found")

    for field in ("name", "description", "color", "auto_assign", "is_active"):
        v = getattr(body, field, None)
        if v is not None:
            setattr(team, field, v)
    if body.lead_id is not None:
        team.lead_id = PydanticObjectId(body.lead_id)
    team.updated_at = datetime.utcnow()
    await team.save()
    return ok(_team_out(team))


@router.delete("/teams/{team_id}")
async def delete_team(team_id: str, tenant: CurrentTenant) -> dict:
    team = await Team.get(team_id)
    if not team or str(team.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="Team not found")
    await team.delete()
    return ok(None, message="Team deleted")


@router.post("/teams/{team_id}/members")
async def add_team_member(team_id: str, body: AddTeamMemberRequest, tenant: CurrentTenant) -> dict:
    team = await Team.get(team_id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    user = await User.get(body.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if PydanticObjectId(body.user_id) not in team.member_ids:
        team.member_ids.append(PydanticObjectId(body.user_id))
        team.members.append({
            "user_id": body.user_id, "name": user.name, "email": user.email,
            "avatar_url": user.avatar_url, "role": "member", "joined_at": datetime.utcnow().isoformat(),
        })
        team.updated_at = datetime.utcnow()
        await team.save()
    return ok(_team_out(team))


@router.delete("/teams/{team_id}/members/{user_id}")
async def remove_team_member(team_id: str, user_id: str, tenant: CurrentTenant) -> dict:
    team = await Team.get(team_id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    team.member_ids = [m for m in team.member_ids if str(m) != user_id]
    team.members = [m for m in team.members if m.get("user_id") != user_id]
    team.updated_at = datetime.utcnow()
    await team.save()
    return ok(_team_out(team))


# ─── SLA Policies ─────────────────────────────────────────────────────────────

def _sla_out(p: SlaPolicy) -> dict:
    return {
        "id": str(p.id),
        "tenant_id": str(p.tenant_id),
        "name": p.name,
        "description": p.description,
        "is_default": p.is_default,
        "is_active": p.is_active,
        "priority": p.priority,
        "first_response_hours": p.first_response_hours,
        "resolution_hours": p.resolution_hours,
        "use_business_hours": p.use_business_hours,
        "escalation_rules": p.escalation_rules,
        "conditions": p.conditions,
        "created_at": p.created_at.isoformat(),
        "updated_at": p.updated_at.isoformat(),
    }


@router.get("/sla-policies")
async def list_sla_policies(tenant: CurrentTenant) -> dict:
    policies = await SlaPolicy.find({"tenant_id": tenant.id}).to_list()
    return ok([_sla_out(p) for p in policies])


@router.post("/sla-policies", status_code=status.HTTP_201_CREATED)
async def create_sla_policy(body: SlaPolicyCreateRequest, tenant: CurrentTenant) -> dict:
    if body.is_default:
        await SlaPolicy.find({"tenant_id": tenant.id, "priority": body.priority}).update(
            {"$set": {"is_default": False}}
        )
    policy = SlaPolicy(
        tenant_id=tenant.id,
        **body.model_dump(),
    )
    await policy.insert()
    return ok(_sla_out(policy))


@router.patch("/sla-policies/{policy_id}")
async def update_sla_policy(policy_id: str, body: SlaPolicyUpdateRequest, tenant: CurrentTenant) -> dict:
    policy = await SlaPolicy.get(policy_id)
    if not policy or str(policy.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="SLA policy not found")
    update_data = body.model_dump(exclude_none=True)
    for k, v in update_data.items():
        setattr(policy, k, v)
    policy.updated_at = datetime.utcnow()
    await policy.save()
    return ok(_sla_out(policy))


@router.delete("/sla-policies/{policy_id}")
async def delete_sla_policy(policy_id: str, tenant: CurrentTenant) -> dict:
    policy = await SlaPolicy.get(policy_id)
    if not policy or str(policy.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="SLA policy not found")
    await policy.delete()
    return ok(None, message="SLA policy deleted")


# ─── Tenant Settings ──────────────────────────────────────────────────────────

# Fields that live directly on the Tenant document (not in the nested settings dict)
_TOP_LEVEL_FIELDS = {"name", "support_email", "primary_color", "custom_domain", "logo_url"}


def _tenant_settings_out(tenant: Tenant) -> dict:
    """Serialise the tenant for the settings page — flattens key settings fields."""
    s = tenant.settings or {}
    return {
        "id": str(tenant.id),
        "slug": tenant.slug,
        "name": tenant.name,
        "plan": tenant.plan.value,
        "status": tenant.status.value,
        "custom_domain": tenant.custom_domain,
        "logo_url": tenant.logo_url,
        "primary_color": tenant.primary_color,
        "support_email": str(tenant.support_email),
        "settings": s,
        # Flatten key settings fields that the frontend reads directly
        "timezone": s.get("timezone", "UTC"),
        "max_agents": s.get("max_agents", 10),
        "trial_ends_at": tenant.trial_ends_at.isoformat() if tenant.trial_ends_at else None,
        "stripe_customer_id": tenant.stripe_customer_id,
        "created_at": tenant.created_at.isoformat(),
        "updated_at": tenant.updated_at.isoformat(),
    }


@router.get("/settings")
@router.get("/tenant")  # alias — frontend historically called /tenant
async def get_settings(tenant: CurrentTenant) -> dict:
    return ok(_tenant_settings_out(tenant))


@router.patch("/settings")
@router.patch("/tenant")  # alias
async def update_settings(body: TenantSettingsUpdateRequest, tenant: CurrentTenant, current_user: CurrentUser) -> dict:
    update_data = body.model_dump(exclude_none=True)

    # ── Persist top-level document fields directly ─────────────────────────
    for field in list(update_data.keys()):
        if field in _TOP_LEVEL_FIELDS:
            setattr(tenant, field, update_data.pop(field))

    # ── Merge remaining keys into the nested settings dict ─────────────────
    if update_data:
        tenant.settings = {**(tenant.settings or {}), **update_data}

    tenant.updated_at = datetime.utcnow()
    await tenant.save()
    return ok(_tenant_settings_out(tenant))



# ─── Webhooks ─────────────────────────────────────────────────────────────────

def _webhook_out(w: WebhookEndpoint) -> dict:
    return {
        "id": str(w.id),
        "tenant_id": str(w.tenant_id),
        "url": w.url,
        "events": w.events,
        "is_active": w.is_active,
        "description": w.description,
        "last_delivered_at": w.last_delivered_at.isoformat() if w.last_delivered_at else None,
        "last_delivery_status": w.last_delivery_status,
        "failure_count": w.failure_count,
        "created_at": w.created_at.isoformat(),
        "updated_at": w.updated_at.isoformat(),
    }


@router.get("/webhooks")
async def list_webhooks(tenant: CurrentTenant) -> dict:
    webhooks = await WebhookEndpoint.find({"tenant_id": tenant.id}).to_list()
    return ok([_webhook_out(w) for w in webhooks])


@router.post("/webhooks", status_code=status.HTTP_201_CREATED)
async def create_webhook(body: WebhookCreateRequest, tenant: CurrentTenant) -> dict:
    webhook = WebhookEndpoint(
        tenant_id=tenant.id,
        url=body.url,
        events=body.events,
        description=body.description,
        secret=create_secure_token(32),
    )
    await webhook.insert()
    return ok(_webhook_out(webhook))


@router.patch("/webhooks/{webhook_id}")
async def update_webhook(webhook_id: str, body: WebhookUpdateRequest, tenant: CurrentTenant) -> dict:
    wh = await WebhookEndpoint.get(webhook_id)
    if not wh or str(wh.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="Webhook not found")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(wh, k, v)
    wh.updated_at = datetime.utcnow()
    await wh.save()
    return ok(_webhook_out(wh))


@router.delete("/webhooks/{webhook_id}")
async def delete_webhook(webhook_id: str, tenant: CurrentTenant) -> dict:
    wh = await WebhookEndpoint.get(webhook_id)
    if not wh or str(wh.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="Webhook not found")
    await wh.delete()
    return ok(None, message="Webhook deleted")


@router.post("/webhooks/{webhook_id}/test")
async def test_webhook(webhook_id: str, tenant: CurrentTenant) -> dict:
    wh = await WebhookEndpoint.get(webhook_id)
    if not wh or str(wh.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="Webhook not found")
    
    from app.workers.webhook_dispatcher import dispatch_webhook
    payload = {"message": "This is a test webhook", "timestamp": datetime.utcnow().isoformat()}
    await dispatch_webhook(webhook_id=webhook_id, event="ping", payload=payload, tenant_id=str(tenant.id))
    return ok({"status": "queued", "message": "Test webhook dispatched"})




@router.get("/webhooks/{webhook_id}/deliveries")
async def get_deliveries(webhook_id: str, tenant: CurrentTenant, limit: int = Query(50, le=200)) -> dict:
    deliveries = (
        await WebhookDelivery.find({"webhook_id": PydanticObjectId(webhook_id), "tenant_id": tenant.id})
        .sort("-delivered_at")
        .limit(limit)
        .to_list()
    )

    def _d(d) -> dict:
        return {
            "id": str(d.id),
            "webhook_id": str(d.webhook_id),
            "event": d.event,
            "response_status": d.response_status,
            "success": d.success,
            "duration_ms": d.duration_ms,
            "error_message": d.error_message,
            "attempt": d.attempt,
            "delivered_at": d.delivered_at.isoformat(),
        }

    return ok([_d(d) for d in deliveries])


@router.post("/webhooks/{webhook_id}/deliveries/{delivery_id}/retry")
async def retry_delivery(webhook_id: str, delivery_id: str, tenant: CurrentTenant) -> dict:
    delivery = await WebhookDelivery.get(delivery_id)
    if not delivery or str(delivery.tenant_id) != str(tenant.id):
        raise HTTPException(status_code=404, detail="Delivery not found")
    # Enqueue through ARQ so the retry is persistent, non-blocking, and counted
    from app.workers.webhook_dispatcher import enqueue_webhook
    await enqueue_webhook(
        webhook_id=webhook_id,
        event=delivery.event,
        payload=delivery.payload,
        tenant_id=str(tenant.id),
    )
    return ok({"job_id": delivery_id, "status": "queued"})


# ─── Audit Log ────────────────────────────────────────────────────────────────

@router.get("/audit-log")
async def list_audit_logs(
    tenant: CurrentTenant,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    resource_type: Optional[str] = Query(None),
    risk_level: Optional[str] = Query(None),
    from_date: Optional[str] = Query(None, alias="from"),
    to_date: Optional[str] = Query(None, alias="to"),
) -> dict:
    from app.services.analytics_service import _parse_date
    query: dict = {"tenant_id": tenant.id}
    if resource_type:
        query["entity_type"] = resource_type
    if risk_level:
        query["details.risk_level"] = risk_level
        
    if from_date or to_date:
        date_query = {}
        if from_date:
            date_query["$gte"] = _parse_date(from_date)
        if to_date:
            date_query["$lte"] = _parse_date(to_date)
        query["created_at"] = date_query

    total = await AuditLog.find(query).count()
    logs = await AuditLog.find(query).sort("-created_at").skip((page - 1) * page_size).limit(page_size).to_list()
    
    def _audit_out(l: AuditLog) -> dict:
        d = l.details or {}
        return {
            "id": str(l.id),
            "actor_id": str(l.user_id) if l.user_id else d.get("actor_id", "system"),
            "actor_name": d.get("actor_name", "System Account"),
            "actor_email": d.get("actor_email", "system@saassupport.io"),
            "action": l.action,
            "resource_type": l.entity_type,
            "resource_id": l.entity_id,
            "resource_summary": d.get("resource_summary"),
            "ip_address": l.ip_address,
            "user_agent": l.user_agent,
            "changes": d.get("changes"),
            "risk_level": d.get("risk_level", "low"),
            "created_at": l.created_at.isoformat(),
        }

    return paginated([_audit_out(l) for l in logs], page, page_size, total)
