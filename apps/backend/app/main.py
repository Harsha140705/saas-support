"""
FastAPI application factory with lifespan, middleware, and router inclusion.
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from app.core.middleware.audit import AuditMiddleware

from app.core.config import settings
from app.core.arq import init_arq_pool, close_arq_pool
from app.db.init import init_database
from app.routers import auth, tickets, notifications, analytics, admin, health, audit_logs
from app.routers.billing import admin_billing_router, webhook_router as billing_webhook_router
from app.routers.blocks import blocks_router, super_blocks_router
from app.websocket.router import ws_router
from app.workers.sla_checker import start_sla_scheduler, stop_sla_scheduler

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Application lifespan: startup and shutdown logic."""
    # ── Startup ──────────────────────────────────────────────────────
    logger.info("Starting SaaS Support backend (env=%s)", settings.ENVIRONMENT)
    await init_database()

    # Initialise ARQ Redis pool (optional — graceful degradation if Redis is down)
    await init_arq_pool()

    await start_sla_scheduler()
    logger.info("Application ready.")

    yield

    # ── Shutdown ─────────────────────────────────────────────────────
    logger.info("Shutting down background workers...")
    await stop_sla_scheduler()
    await close_arq_pool()
    logger.info("Shutdown complete.")


def create_app() -> FastAPI:
    app = FastAPI(
        title="SaaS Support Ticket System API",
        description="Multi-tenant support ticket system with real-time WebSocket updates.",
        version="1.0.0",
        docs_url="/api/docs" if settings.ENVIRONMENT != "production" else None,
        redoc_url="/api/redoc" if settings.ENVIRONMENT != "production" else None,
        openapi_url="/api/openapi.json" if settings.ENVIRONMENT != "production" else None,
        lifespan=lifespan,
    )

    # ── Middleware ────────────────────────────────────────────────────
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(GZipMiddleware, minimum_size=1000)
    app.add_middleware(AuditMiddleware)

    # ── Request ID middleware ─────────────────────────────────────────
    @app.middleware("http")
    async def request_id_middleware(request: Request, call_next):  # type: ignore[no-untyped-def]
        import uuid
        request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response

    # ── Global exception handler ──────────────────────────────────────
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled exception for %s %s", request.method, request.url)
        error_message = (
            str(exc) if settings.ENVIRONMENT == "development" else "An internal server error occurred."
        )
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "message": "An internal server error occurred.",
                "errors": [{"code": "INTERNAL_ERROR", "message": error_message}],
            },
        )

    # ── Routers ───────────────────────────────────────────────────────
    api_prefix = "/api/v1"
    app.include_router(health.router, prefix=api_prefix, tags=["Health"])
    app.include_router(auth.router, prefix=f"{api_prefix}/auth", tags=["Auth"])
    app.include_router(tickets.router, prefix=f"{api_prefix}/tickets", tags=["Tickets"])
    app.include_router(
        notifications.router,
        prefix=f"{api_prefix}/notifications",
        tags=["Notifications"],
    )
    app.include_router(
        analytics.router,
        prefix=f"{api_prefix}/analytics",
        tags=["Analytics"],
    )
    app.include_router(admin.router, prefix=f"{api_prefix}/admin", tags=["Admin"])
    app.include_router(admin_billing_router, prefix=f"{api_prefix}/admin", tags=["Billing"])
    app.include_router(blocks_router, prefix=f"{api_prefix}/admin", tags=["Blocks"])
    app.include_router(billing_webhook_router, prefix=f"{api_prefix}/billing", tags=["Billing Webhook"])
    app.include_router(super_blocks_router, prefix=f"{api_prefix}", tags=["Super Admin"])
    app.include_router(audit_logs.router, prefix=f"{api_prefix}/audit-logs", tags=["Audit Log"])
    app.include_router(ws_router, prefix="/ws", tags=["WebSocket"])

    return app


app = create_app()
