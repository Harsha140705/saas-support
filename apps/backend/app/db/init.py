"""
Beanie ODM initialization — registers all Document models with MongoDB.
"""
from __future__ import annotations

import logging

import motor.motor_asyncio
from beanie import init_beanie

from app.core.config import settings

logger = logging.getLogger(__name__)


async def init_database() -> None:
    """Initialize MongoDB connection and register all Beanie document models."""
    logger.info("Connecting to MongoDB at %s (db=%s)", settings.MONGODB_URL.split("@")[-1], settings.DATABASE_NAME)

    client = motor.motor_asyncio.AsyncIOMotorClient(
        settings.MONGODB_URL,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=5000,
    )

    # Import all document models here to register them
    from app.models.tenant import Tenant
    from app.models.user import User
    from app.models.ticket import Ticket
    from app.models.comment import Comment
    from app.models.ticket_event import TicketEvent
    from app.models.notification import Notification
    from app.models.sla_policy import SlaPolicy
    from app.models.team import Team
    from app.models.webhook import WebhookEndpoint, WebhookDelivery
    from app.models.audit_log import AuditLog
    from app.models.analytics_export import AnalyticsExport

    await init_beanie(
        database=client[settings.DATABASE_NAME],
        document_models=[
            Tenant,
            User,
            Ticket,
            Comment,
            TicketEvent,
            Notification,
            SlaPolicy,
            Team,
            WebhookEndpoint,
            WebhookDelivery,
            AuditLog,
            AnalyticsExport,
        ],
    )

    logger.info("Database initialized — %d models registered.", 10)
