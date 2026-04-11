"""
ARQ Redis pool — singleton shared between the FastAPI app and APScheduler jobs.

Usage:
    await init_arq_pool()        # call once at startup
    pool = get_arq_pool()        # returns None if ARQ is not available
    await close_arq_pool()       # call at shutdown
"""
from __future__ import annotations

import logging
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

_pool: Optional[object] = None  # type: arq.connections.ArqRedis at runtime


async def init_arq_pool():  # type: ignore[return]
    """Create and cache the ARQ Redis connection pool."""
    global _pool
    try:
        from arq import create_pool
        from arq.connections import RedisSettings

        _pool = await create_pool(RedisSettings.from_dsn(settings.REDIS_URL))
        logger.info("ARQ Redis pool initialised → %s", settings.REDIS_URL)
        return _pool
    except Exception as exc:
        logger.warning(
            "ARQ pool init failed (%s) — webhook/SLA tasks will run inline",
            exc,
        )
        return None


async def close_arq_pool() -> None:
    """Close the ARQ connection pool gracefully."""
    global _pool
    if _pool is not None:
        try:
            await _pool.aclose()  # type: ignore[attr-defined]
        except Exception:
            pass
        _pool = None
        logger.info("ARQ Redis pool closed")


def get_arq_pool():  # type: ignore[return]
    """Return the active ARQ pool, or None if ARQ is not configured."""
    return _pool
