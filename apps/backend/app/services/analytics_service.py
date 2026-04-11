"""Analytics service — MongoDB aggregation pipelines for all chart endpoints."""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Any, Dict, List, Optional

from motor.motor_asyncio import AsyncIOMotorCollection
from app.models.ticket import Ticket

logger = logging.getLogger(__name__)


def _parse_date(date_str: str) -> datetime:
    """Parse ISO date string."""
    try:
        return datetime.fromisoformat(date_str.replace("Z", "+00:00"))
    except Exception:
        return datetime.utcnow()


def _date_group(granularity: str) -> dict:
    fmt = {"day": "%Y-%m-%d", "week": "%Y-W%V", "month": "%Y-%m"}[granularity]
    return {"$dateToString": {"format": fmt, "date": "$created_at"}}


class AnalyticsService:
    def _tickets_coll(self) -> AsyncIOMotorCollection:
        return Ticket.get_motor_collection()

    async def get_summary(
        self,
        tenant_id: str,
        from_date: str,
        to_date: str,
        team_id: Optional[str] = None,
        agent_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        from beanie import PydanticObjectId
        coll = self._tickets_coll()
        match: dict = {
            "tenant_id": PydanticObjectId(tenant_id),
            "created_at": {"$gte": _parse_date(from_date), "$lte": _parse_date(to_date)},
        }
        if team_id:
            match["team_id"] = PydanticObjectId(team_id)
        if agent_id:
            match["assignee_id"] = PydanticObjectId(agent_id)

        pipeline = [
            {"$match": match},
            {"$group": {
                "_id": None,
                "total_tickets": {"$sum": 1},
                "open_tickets": {"$sum": {"$cond": [{"$in": ["$status", ["open", "pending", "in_progress", "on_hold", "reopened"]]}, 1, 0]}},
                "resolved_tickets": {"$sum": {"$cond": [{"$eq": ["$status", "resolved"]}, 1, 0]}},
                "avg_first_response_hours": {"$avg": {
                    "$cond": {
                        "if": "$first_response_at",
                        "then": {"$divide": [{"$subtract": ["$first_response_at", "$created_at"]}, 3600000]},
                        "else": None,
                    }
                }},
                "avg_resolution_hours": {"$avg": {
                    "$cond": {
                        "if": "$resolved_at",
                        "then": {"$divide": [{"$subtract": ["$resolved_at", "$created_at"]}, 3600000]},
                        "else": None,
                    }
                }},
                "avg_csat_score": {"$avg": "$csat.score"},
                "csat_count": {"$sum": {"$cond": [{"$ifNull": ["$csat.score", False]}, 1, 0]}},
                "breached": {"$sum": {"$cond": ["$sla.is_resolution_breached", 1, 0]}},
            }},
        ]

        results = await coll.aggregate(pipeline).to_list(1)
        if not results:
            return {"period": {"from": from_date, "to": to_date}, "total_tickets": 0, "open_tickets": 0, "resolved_tickets": 0, "avg_first_response_hours": 0, "avg_resolution_hours": 0, "sla_compliance_rate": 1.0, "avg_csat_score": 0, "csat_response_count": 0, "reopen_rate": 0, "change_percents": {"total_tickets": 0, "avg_first_response_hours": 0, "avg_resolution_hours": 0, "sla_compliance_rate": 0, "avg_csat_score": 0}}

        r = results[0]
        total = r["total_tickets"]
        breached = r["breached"]
        return {
            "period": {"from": from_date, "to": to_date},
            "total_tickets": total,
            "open_tickets": r["open_tickets"],
            "resolved_tickets": r["resolved_tickets"],
            "avg_first_response_hours": round(r["avg_first_response_hours"] or 0, 2),
            "avg_resolution_hours": round(r["avg_resolution_hours"] or 0, 2),
            "sla_compliance_rate": round((total - breached) / max(total, 1), 4),
            "avg_csat_score": round(r["avg_csat_score"] or 0, 2),
            "csat_response_count": r["csat_count"],
            "reopen_rate": 0.0,
            "top_category": None,
            "change_percents": {"total_tickets": 0, "avg_first_response_hours": 0, "avg_resolution_hours": 0, "sla_compliance_rate": 0, "avg_csat_score": 0},
        }

    async def get_ticket_volume(self, tenant_id: str, from_date: str, to_date: str, granularity: str = "day", team_id: Optional[str] = None) -> List[dict]:
        from beanie import PydanticObjectId
        coll = self._tickets_coll()
        match: dict = {"tenant_id": PydanticObjectId(tenant_id), "created_at": {"$gte": _parse_date(from_date), "$lte": _parse_date(to_date)}}
        if team_id:
            match["team_id"] = PydanticObjectId(team_id)

        pipeline = [
            {"$match": match},
            {"$group": {
                "_id": _date_group(granularity),
                "created": {"$sum": 1},
                "resolved": {"$sum": {"$cond": [{"$eq": ["$status", "resolved"]}, 1, 0]}},
                "closed": {"$sum": {"$cond": [{"$eq": ["$status", "closed"]}, 1, 0]}},
                "reopened": {"$sum": {"$cond": [{"$eq": ["$status", "reopened"]}, 1, 0]}},
            }},
            {"$sort": {"_id": 1}},
        ]
        results = await coll.aggregate(pipeline).to_list(None)
        return [{"date": r["_id"], "created": r["created"], "resolved": r["resolved"], "closed": r["closed"], "reopened": r["reopened"]} for r in results]

    async def get_open_vs_resolved(self, tenant_id: str, from_date: str, to_date: str, granularity: str = "day") -> List[dict]:
        data = await self.get_ticket_volume(tenant_id, from_date, to_date, granularity)
        return [{"date": d["date"], "open": d["created"] - d["resolved"], "resolved": d["resolved"]} for d in data]

    async def get_response_time(self, tenant_id: str, from_date: str, to_date: str, granularity: str = "day", team_id: Optional[str] = None, agent_id: Optional[str] = None) -> List[dict]:
        from beanie import PydanticObjectId
        coll = self._tickets_coll()
        match: dict = {"tenant_id": PydanticObjectId(tenant_id), "created_at": {"$gte": _parse_date(from_date), "$lte": _parse_date(to_date)}, "first_response_at": {"$exists": True}}
        if team_id:
            match["team_id"] = PydanticObjectId(team_id)
        if agent_id:
            match["assignee_id"] = PydanticObjectId(agent_id)

        pipeline = [
            {"$match": match},
            {"$addFields": {"response_hours": {"$divide": [{"$subtract": ["$first_response_at", "$created_at"]}, 3600000]}}},
            {"$group": {
                "_id": _date_group(granularity),
                "avg": {"$avg": "$response_hours"},
                "median": {"$avg": "$response_hours"},  # approximate
            }},
            {"$sort": {"_id": 1}},
        ]
        results = await coll.aggregate(pipeline).to_list(None)
        return [{"date": r["_id"], "avg_first_response_hours": round(r["avg"] or 0, 2), "median_first_response_hours": round(r["median"] or 0, 2), "sla_target_hours": 4.0} for r in results]

    async def get_mtr(self, tenant_id: str, from_date: str, to_date: str, granularity: str = "week", team_id: Optional[str] = None, agent_id: Optional[str] = None) -> List[dict]:
        from beanie import PydanticObjectId
        coll = self._tickets_coll()
        match: dict = {"tenant_id": PydanticObjectId(tenant_id), "created_at": {"$gte": _parse_date(from_date), "$lte": _parse_date(to_date)}, "resolved_at": {"$exists": True}}
        if team_id:
            match["team_id"] = PydanticObjectId(team_id)
        pipeline = [
            {"$match": match},
            {"$addFields": {"resolution_hours": {"$divide": [{"$subtract": ["$resolved_at", "$created_at"]}, 3600000]}}},
            {"$group": {"_id": _date_group(granularity), "avg_mtr": {"$avg": "$resolution_hours"}}},
            {"$sort": {"_id": 1}},
        ]
        results = await coll.aggregate(pipeline).to_list(None)
        return [{"date": r["_id"], "avg_mtr": round(r["avg_mtr"] or 0, 2), "sla_target_hours": 24.0} for r in results]

    async def get_sla_compliance(self, tenant_id: str, from_date: str, to_date: str, team_id: Optional[str] = None) -> dict:
        from beanie import PydanticObjectId
        coll = self._tickets_coll()
        match: dict = {"tenant_id": PydanticObjectId(tenant_id), "created_at": {"$gte": _parse_date(from_date), "$lte": _parse_date(to_date)}, "sla": {"$exists": True}}
        if team_id:
            match["team_id"] = PydanticObjectId(team_id)
        pipeline = [
            {"$match": match},
            {"$group": {
                "_id": None,
                "total": {"$sum": 1},
                "resolution_breached": {"$sum": {"$cond": ["$sla.is_resolution_breached", 1, 0]}},
                "first_response_breached": {"$sum": {"$cond": ["$sla.is_first_response_breached", 1, 0]}},
            }},
        ]
        results = await coll.aggregate(pipeline).to_list(1)
        if not results:
            return {"total_tickets": 0, "compliant_tickets": 0, "compliance_rate": 1.0, "first_response_compliance": 1.0, "resolution_compliance": 1.0, "by_priority": []}
        r = results[0]
        total = r["total"] or 1
        return {
            "total_tickets": r["total"],
            "compliant_tickets": r["total"] - r["resolution_breached"],
            "compliance_rate": round((r["total"] - r["resolution_breached"]) / total, 4),
            "first_response_compliance": round((r["total"] - r["first_response_breached"]) / total, 4),
            "resolution_compliance": round((r["total"] - r["resolution_breached"]) / total, 4),
            "by_priority": [],
        }

    async def get_csat(self, tenant_id: str, from_date: str, to_date: str, granularity: str = "week", agent_id: Optional[str] = None) -> List[dict]:
        from beanie import PydanticObjectId
        coll = self._tickets_coll()
        match: dict = {"tenant_id": PydanticObjectId(tenant_id), "created_at": {"$gte": _parse_date(from_date), "$lte": _parse_date(to_date)}, "csat": {"$exists": True}}
        if agent_id:
            match["assignee_id"] = PydanticObjectId(agent_id)
        pipeline = [
            {"$match": match},
            {"$group": {"_id": _date_group(granularity), "avg_score": {"$avg": "$csat.score"}, "count": {"$sum": 1}}},
            {"$sort": {"_id": 1}},
        ]
        results = await coll.aggregate(pipeline).to_list(None)
        return [{"date": r["_id"], "avg_score": round(r["avg_score"] or 0, 2), "response_count": r["count"]} for r in results]

    async def get_categories(self, tenant_id: str, from_date: str, to_date: str) -> List[dict]:
        from beanie import PydanticObjectId
        coll = self._tickets_coll()
        pipeline = [
            {"$match": {"tenant_id": PydanticObjectId(tenant_id), "created_at": {"$gte": _parse_date(from_date), "$lte": _parse_date(to_date)}}},
            {"$group": {"_id": "$category", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
        ]
        results = await coll.aggregate(pipeline).to_list(None)
        total = sum(r["count"] for r in results) or 1
        return [{"category": r["_id"] or "Uncategorized", "count": r["count"], "percent": round(r["count"] / total * 100, 2)} for r in results]

    async def get_peak_hours(self, tenant_id: str, from_date: str, to_date: str) -> List[dict]:
        from beanie import PydanticObjectId
        coll = self._tickets_coll()
        pipeline = [
            {"$match": {"tenant_id": PydanticObjectId(tenant_id), "created_at": {"$gte": _parse_date(from_date), "$lte": _parse_date(to_date)}}},
            {"$group": {
                "_id": {"hour": {"$hour": "$created_at"}, "dow": {"$dayOfWeek": "$created_at"}},
                "count": {"$sum": 1},
            }},
        ]
        results = await coll.aggregate(pipeline).to_list(None)
        max_count = max((r["count"] for r in results), default=1)
        return [{"hour": r["_id"]["hour"], "day_of_week": r["_id"]["dow"] - 1, "count": r["count"], "intensity": round(r["count"] / max_count, 4)} for r in results]

    async def get_agent_performance(self, tenant_id: str, from_date: str, to_date: str, team_id: Optional[str] = None, sort_by: str = "resolved_tickets", sort_order: str = "desc") -> List[dict]:
        from beanie import PydanticObjectId
        coll = self._tickets_coll()
        match: dict = {"tenant_id": PydanticObjectId(tenant_id), "created_at": {"$gte": _parse_date(from_date), "$lte": _parse_date(to_date)}, "assignee_id": {"$exists": True}}
        if team_id:
            match["team_id"] = PydanticObjectId(team_id)

        pipeline = [
            {"$match": match},
            {"$group": {
                "_id": "$assignee_id",
                "agent_name": {"$first": "$assignee.name"},
                "agent_avatar": {"$first": "$assignee.avatar_url"},
                "open": {"$sum": {"$cond": [{"$in": ["$status", ["open", "pending", "in_progress", "on_hold", "reopened"]]}, 1, 0]}},
                "resolved": {"$sum": {"$cond": [{"$eq": ["$status", "resolved"]}, 1, 0]}},
                "avg_first_response_hours": {"$avg": {"$cond": {"if": "$first_response_at", "then": {"$divide": [{"$subtract": ["$first_response_at", "$created_at"]}, 3600000]}, "else": None}}},
                "avg_resolution_hours": {"$avg": {"$cond": {"if": "$resolved_at", "then": {"$divide": [{"$subtract": ["$resolved_at", "$created_at"]}, 3600000]}, "else": None}}},
                "avg_csat": {"$avg": "$csat.score"},
                "total": {"$sum": 1},
                "breached": {"$sum": {"$cond": ["$sla.is_resolution_breached", 1, 0]}},
            }},
            {"$sort": {sort_by: -1 if sort_order == "desc" else 1}},
        ]
        results = await coll.aggregate(pipeline).to_list(None)
        return [
            {
                "agent_id": str(r["_id"]),
                "agent_name": r["agent_name"] or "Unknown",
                "agent_avatar": r.get("agent_avatar"),
                "open_tickets": r["open"],
                "resolved_tickets": r["resolved"],
                "avg_first_response_hours": round(r["avg_first_response_hours"] or 0, 2),
                "avg_resolution_hours": round(r["avg_resolution_hours"] or 0, 2),
                "sla_compliance_rate": round((r["total"] - r["breached"]) / max(r["total"], 1), 4),
                "avg_csat_score": round(r["avg_csat"] or 0, 2),
                "breached_tickets": r["breached"],
            }
            for r in results
        ]


analytics_service = AnalyticsService()
