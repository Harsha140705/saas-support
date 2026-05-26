"""Analytics router."""
from __future__ import annotations

from typing import Optional

import csv
import io
from fastapi import APIRouter, Depends, Query, BackgroundTasks
from fastapi.responses import Response
import asyncio
from datetime import datetime

from app.core.dependencies import CurrentTenant, CurrentUser, require_supervisor
from app.schemas.common import ok
from app.services.analytics_service import analytics_service

router = APIRouter(dependencies=[require_supervisor()])


@router.get("/summary")
async def get_summary(
    tenant: CurrentTenant,
    current_user: CurrentUser,
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
    team_id: Optional[str] = Query(None),
    agent_id: Optional[str] = Query(None),
) -> dict:
    data = await analytics_service.get_summary(
        tenant_id=str(tenant.id),
        from_date=from_date,
        to_date=to_date,
        team_id=team_id,
        agent_id=agent_id,
    )
    return ok(data)


@router.get("/ticket-volume")
async def get_ticket_volume(
    tenant: CurrentTenant,
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
    granularity: str = Query("day"),
    team_id: Optional[str] = Query(None),
) -> dict:
    data = await analytics_service.get_ticket_volume(
        tenant_id=str(tenant.id),
        from_date=from_date,
        to_date=to_date,
        granularity=granularity,
        team_id=team_id,
    )
    return ok(data)


@router.get("/open-vs-resolved")
async def get_open_vs_resolved(
    tenant: CurrentTenant,
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
    granularity: str = Query("day"),
) -> dict:
    data = await analytics_service.get_open_vs_resolved(
        tenant_id=str(tenant.id),
        from_date=from_date,
        to_date=to_date,
        granularity=granularity,
    )
    return ok(data)


@router.get("/response-time")
async def get_response_time(
    tenant: CurrentTenant,
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
    granularity: str = Query("day"),
    team_id: Optional[str] = Query(None),
    agent_id: Optional[str] = Query(None),
) -> dict:
    data = await analytics_service.get_response_time(
        tenant_id=str(tenant.id),
        from_date=from_date,
        to_date=to_date,
        granularity=granularity,
        team_id=team_id,
        agent_id=agent_id,
    )
    return ok(data)


@router.get("/mtr")
async def get_mtr(
    tenant: CurrentTenant,
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
    granularity: str = Query("week"),
    team_id: Optional[str] = Query(None),
    agent_id: Optional[str] = Query(None),
) -> dict:
    data = await analytics_service.get_mtr(
        tenant_id=str(tenant.id),
        from_date=from_date,
        to_date=to_date,
        granularity=granularity,
        team_id=team_id,
        agent_id=agent_id,
    )
    return ok(data)


@router.get("/sla-compliance")
async def get_sla_compliance(
    tenant: CurrentTenant,
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
    team_id: Optional[str] = Query(None),
) -> dict:
    data = await analytics_service.get_sla_compliance(
        tenant_id=str(tenant.id),
        from_date=from_date,
        to_date=to_date,
        team_id=team_id,
    )
    return ok(data)


@router.get("/csat")
async def get_csat(
    tenant: CurrentTenant,
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
    granularity: str = Query("week"),
    agent_id: Optional[str] = Query(None),
) -> dict:
    data = await analytics_service.get_csat(
        tenant_id=str(tenant.id),
        from_date=from_date,
        to_date=to_date,
        granularity=granularity,
        agent_id=agent_id,
    )
    return ok(data)


@router.get("/categories")
async def get_categories(
    tenant: CurrentTenant,
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
) -> dict:
    data = await analytics_service.get_categories(str(tenant.id), from_date, to_date)
    return ok(data)


@router.get("/peak-hours")
async def get_peak_hours(
    tenant: CurrentTenant,
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
) -> dict:
    data = await analytics_service.get_peak_hours(str(tenant.id), from_date, to_date)
    return ok(data)


@router.get("/agent-performance")
async def get_agent_performance(
    tenant: CurrentTenant,
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
    team_id: Optional[str] = Query(None),
    sort_by: str = Query("resolved_tickets"),
    sort_order: str = Query("desc"),
) -> dict:
    data = await analytics_service.get_agent_performance(
        tenant_id=str(tenant.id),
        from_date=from_date,
        to_date=to_date,
        team_id=team_id,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return ok(data)


@router.post("/export")
async def start_export(body: dict, tenant: CurrentTenant, current_user: CurrentUser, background_tasks: BackgroundTasks) -> dict:
    from app.models.analytics_export import AnalyticsExport
    
    export_job = AnalyticsExport(
        tenant_id=tenant.id,
        user_id=current_user.id,
        status="pending"
    )
    await export_job.insert()

    async def _generate_csv(job_id: str, tenant_id: str):
        from app.models.ticket import Ticket

        job = await AnalyticsExport.get(job_id)
        if not job:
            return
        job.status = "processing"
        await job.save()

        try:
            tickets = await Ticket.find(Ticket.tenant_id == job.tenant_id).to_list()
            buf = io.StringIO()
            writer = csv.writer(buf)
            writer.writerow(["id", "number", "subject", "status", "priority", "created_at", "updated_at"])
            for t in tickets:
                writer.writerow([
                    str(t.id),
                    t.number,
                    t.subject,
                    t.status.value if hasattr(t.status, "value") else t.status,
                    t.priority.value if hasattr(t.priority, "value") else t.priority,
                    t.created_at.isoformat(),
                    t.updated_at.isoformat(),
                ])
            job.csv_content = buf.getvalue()
            job.download_url = f"/api/v1/analytics/export/{job_id}/download"
            job.status = "done"
            job.completed_at = datetime.utcnow()
        except Exception as e:
            job.status = "failed"
            job.error_message = str(e)
            job.completed_at = datetime.utcnow()

        await job.save()
        
    background_tasks.add_task(_generate_csv, str(export_job.id), str(tenant.id))

    return ok({
        "job_id": str(export_job.id),
        "status": "pending",
        "download_url": None,
        "estimated_complete_at": None,
    })


@router.get("/export/{job_id}")
async def get_export_status(job_id: str, tenant: CurrentTenant) -> dict:
    from app.models.analytics_export import AnalyticsExport
    job = await AnalyticsExport.get(job_id)
    if not job or str(job.tenant_id) != str(tenant.id):
        return ok({"job_id": job_id, "status": "not_found", "download_url": None})
        
    return ok({
        "job_id": job_id,
        "status": job.status,
        "download_url": job.download_url,
        "error_message": job.error_message,
    })


@router.get("/export/{job_id}/download")
async def download_export(job_id: str, tenant: CurrentTenant) -> Response:
    from app.models.analytics_export import AnalyticsExport

    job = await AnalyticsExport.get(job_id)
    if not job or str(job.tenant_id) != str(tenant.id) or job.status != "done" or not job.csv_content:
        return Response(status_code=404, content="Export not found or not ready")

    return Response(
        content=job.csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="analytics-export-{job_id}.csv"'},
    )
