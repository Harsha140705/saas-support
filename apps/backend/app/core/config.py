"""
Application configuration using pydantic-settings.
All values are loaded from environment variables / .env file.
"""
from __future__ import annotations

from functools import lru_cache
from typing import List, Optional

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # ── App ───────────────────────────────────────────────────────────
    APP_NAME: str = "SaaS Support"
    ENVIRONMENT: str = "development"  # development | staging | production
    DEBUG: bool = False
    LOG_LEVEL: str = "INFO"

    # ── MongoDB ───────────────────────────────────────────────────────
    MONGODB_URL: str = "mongodb://localhost:27017/saas_support"
    DATABASE_NAME: str = "saas_support"

    # ── JWT RS256 ─────────────────────────────────────────────────────
    # For RS256, load private/public key PEM content from env.
    # In development, fall back to a HS256 secret for simplicity.
    JWT_ALGORITHM: str = "RS256"
    JWT_PRIVATE_KEY: Optional[str] = None  # PEM content, newlines as \n
    JWT_PUBLIC_KEY: Optional[str] = None   # PEM content
    JWT_SECRET_KEY: str = "change-me-in-production-use-rs256-keys"  # HS256 fallback
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # ── BCRYPT ────────────────────────────────────────────────────────
    BCRYPT_ROUNDS: int = 12

    # ── TOTP / MFA ────────────────────────────────────────────────────
    MFA_ISSUER: str = "SaaSSupport"
    MFA_TOKEN_EXPIRE_MINUTES: int = 5

    # ── CORS ──────────────────────────────────────────────────────────
    FRONTEND_URL: str = "http://localhost:3000"

    CORS_ORIGINS: str | List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:3002",
        "http://localhost:3003",
        "http://localhost:3004",
        "http://localhost:3005",
        "http://localhost:3006",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors(cls, v: str | List[str]) -> List[str]:
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(",") if origin.strip()]
        return v

    # ── AWS S3 ────────────────────────────────────────────────────────
    AWS_ACCESS_KEY_ID: Optional[str] = None
    AWS_SECRET_ACCESS_KEY: Optional[str] = None
    AWS_REGION: str = "us-east-1"
    S3_BUCKET_NAME: Optional[str] = None
    S3_PRESIGNED_URL_EXPIRY: int = 3600  # seconds

    # ── SendGrid ──────────────────────────────────────────────────────
    SENDGRID_API_KEY: Optional[str] = None
    SENDGRID_FROM_EMAIL: str = "support@saassupport.io"
    SENDGRID_FROM_NAME: str = "SaaS Support"

    # ── Pagination ────────────────────────────────────────────────────
    DEFAULT_PAGE_SIZE: int = 25
    MAX_PAGE_SIZE: int = 100

    # ── SLA scheduler interval ────────────────────────────────────────
    SLA_CHECK_INTERVAL_SECONDS: int = 60
    STALE_TICKET_CHECK_INTERVAL_HOURS: int = 6
    DIGEST_SCHEDULE_HOUR: int = 8  # 8 AM UTC

    # ── Redis / ARQ task queue ───────────────────────────────────
    REDIS_URL: str = "redis://localhost:6379/0"
    WEBHOOK_MAX_RETRIES: int = 5          # max delivery attempts (incl. first try)
    WEBHOOK_RETRY_BACKOFF_SECONDS: int = 60    # base backoff for first retry
    WEBHOOK_AUTO_DISABLE_THRESHOLD: int = 10   # disable endpoint after N failures

    # ── Stripe billing ───────────────────────────────────────────
    STRIPE_SECRET_KEY: Optional[str] = None        # sk_live_... or sk_test_...
    STRIPE_WEBHOOK_SECRET: Optional[str] = None    # whsec_...
    STRIPE_PRICE_STARTER: Optional[str] = None     # price_...
    STRIPE_PRICE_GROWTH: Optional[str] = None      # price_...
    STRIPE_PRICE_ENTERPRISE: Optional[str] = None  # price_...
    STRIPE_SUCCESS_URL: str = "http://localhost:3000/settings?billing=success"
    STRIPE_CANCEL_URL: str = "http://localhost:3000/settings?billing=cancelled"

    # ── WebSocket heartbeat ───────────────────────────────────────────
    WS_HEARTBEAT_INTERVAL_SECONDS: int = 30
    WS_MAX_CONNECTIONS_PER_TENANT: int = 500

    # ── File uploads ──────────────────────────────────────────────────
    MAX_ATTACHMENT_SIZE_MB: int = 25
    ALLOWED_ATTACHMENT_TYPES: List[str] = [
        "image/jpeg", "image/png", "image/gif", "image/webp",
        "application/pdf",
        "text/plain", "text/csv",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/zip",
    ]

    @property
    def use_rs256(self) -> bool:
        return bool(self.JWT_PRIVATE_KEY and self.JWT_PUBLIC_KEY)


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
