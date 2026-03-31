"""Analytics Pydantic v2 schemas."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class GranularityEnum(str, Enum):
    DAY = "day"
    WEEK = "week"
    MONTH = "month"


class DateRangeParams(BaseModel):
    from_date: datetime = Field(alias="from")
    to_date: datetime = Field(alias="to")
    granularity: GranularityEnum = GranularityEnum.DAY
    team_id: Optional[str] = None
    agent_id: Optional[str] = None

    model_config = {"populate_by_name": True}


class ChangePercents(BaseModel):
    total_tickets: float
    avg_first_response_hours: float
    avg_resolution_hours: float
    sla_compliance_rate: float
    avg_csat_score: float


class AnalyticsSummaryOut(BaseModel):
    period: Dict[str, str]
    total_tickets: int
    open_tickets: int
    resolved_tickets: int
    avg_first_response_hours: float
    avg_resolution_hours: float
    sla_compliance_rate: float
    avg_csat_score: float
    csat_response_count: int
    reopen_rate: float
    top_category: Optional[str] = None
    change_percents: ChangePercents


class TicketVolumePoint(BaseModel):
    date: str
    created: int
    resolved: int
    closed: int
    reopened: int


class OpenVsResolvedPoint(BaseModel):
    date: str
    open: int
    resolved: int


class ResponseTimePoint(BaseModel):
    date: str
    avg_first_response_hours: float
    median_first_response_hours: float
    sla_target_hours: float


class MtrPoint(BaseModel):
    date: str
    avg_mtr: float
    sla_target_hours: float


class SlaPriorityCompliance(BaseModel):
    priority: str
    compliance_rate: float
    total_tickets: int


class SlaComplianceOut(BaseModel):
    total_tickets: int
    compliant_tickets: int
    compliance_rate: float
    first_response_compliance: float
    resolution_compliance: float
    by_priority: List[SlaPriorityCompliance]


class CsatPoint(BaseModel):
    date: str
    avg_score: float
    response_count: int


class CategoryPoint(BaseModel):
    category: str
    count: int
    percent: float


class PeakHoursPoint(BaseModel):
    hour: int
    day_of_week: int
    count: int
    intensity: float  # 0-1 normalized


class AgentPerformanceRow(BaseModel):
    agent_id: str
    agent_name: str
    agent_avatar: Optional[str] = None
    open_tickets: int
    resolved_tickets: int
    avg_first_response_hours: float
    avg_resolution_hours: float
    sla_compliance_rate: float
    avg_csat_score: float
    breached_tickets: int


class ExportRequest(BaseModel):
    from_date: datetime = Field(alias="from")
    to_date: datetime = Field(alias="to")
    format: str = Field(pattern="^(csv|pdf)$")
    report_type: str
    team_id: Optional[str] = None
    agent_id: Optional[str] = None

    model_config = {"populate_by_name": True}


class ExportJobOut(BaseModel):
    job_id: str
    status: str  # pending | processing | done | failed
    download_url: Optional[str] = None
    estimated_complete_at: Optional[datetime] = None
