"""
Stripe billing service — wraps the stripe-python SDK for async FastAPI use.

All Stripe SDK calls are synchronous HTTP; they're run via asyncio.to_thread()
so they don't block the event loop.
"""
from __future__ import annotations

import asyncio
import logging
from datetime import datetime
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

# ── Plan ↔ Stripe Price ID mapping ───────────────────────────────────────────

def _plan_to_price() -> dict[str, str]:
    """Build the plan→price map at call time (settings may not be populated at import)."""
    return {
        k: v for k, v in {
            "starter":    settings.STRIPE_PRICE_STARTER,
            "growth":     settings.STRIPE_PRICE_GROWTH,
            "enterprise": settings.STRIPE_PRICE_ENTERPRISE,
        }.items() if v
    }


def _price_to_plan() -> dict[str, str]:
    return {v: k for k, v in _plan_to_price().items()}


def _stripe():
    """Return a configured stripe module. Raises RuntimeError if not installed."""
    try:
        import stripe as _stripe_module
        _stripe_module.api_key = settings.STRIPE_SECRET_KEY
        return _stripe_module
    except ImportError:
        raise RuntimeError("stripe package is not installed. Run: pip install stripe")


# ── Customer management ───────────────────────────────────────────────────────

async def ensure_stripe_customer(tenant) -> str:  # type: ignore[return]
    """
    Return the Stripe customer ID for the tenant, creating one if needed.
    Persists the new customer ID back to the Tenant document.
    """
    if tenant.stripe_customer_id:
        return tenant.stripe_customer_id

    s = _stripe()
    email = str(tenant.billing_email or tenant.support_email)
    customer = await asyncio.to_thread(
        s.Customer.create,
        email=email,
        name=tenant.name,
        metadata={"tenant_id": str(tenant.id), "tenant_slug": tenant.slug},
    )
    tenant.stripe_customer_id = customer["id"]
    await tenant.save()
    logger.info("Created Stripe customer %s for tenant %s", customer["id"], tenant.slug)
    return customer["id"]


# ── Checkout ──────────────────────────────────────────────────────────────────

async def create_checkout_session(
    tenant,  # type: ignore[return]
    plan: str,
    success_url: str,
    cancel_url: str,
) -> str:
    """Create a Stripe Checkout Session for a subscription upgrade. Returns the URL."""
    price_map = _plan_to_price()
    price_id = price_map.get(plan)
    if not price_id:
        raise ValueError(
            f"No Stripe price ID configured for plan '{plan}'. "
            "Set STRIPE_PRICE_{PLAN} in your environment."
        )

    customer_id = await ensure_stripe_customer(tenant)
    s = _stripe()

    session = await asyncio.to_thread(
        s.checkout.Session.create,
        customer=customer_id,
        mode="subscription",
        line_items=[{"price": price_id, "quantity": 1}],
        success_url=success_url,
        cancel_url=cancel_url,
        allow_promotion_codes=True,
        metadata={"tenant_id": str(tenant.id), "plan": plan},
        subscription_data={
            "metadata": {"tenant_id": str(tenant.id), "plan": plan},
        },
    )
    logger.info("Checkout session %s created for tenant %s (plan=%s)", session["id"], tenant.slug, plan)
    return session["url"]


# ── Customer Portal ───────────────────────────────────────────────────────────

async def create_portal_session(tenant, return_url: str) -> str:  # type: ignore[return]
    """Create a Stripe Customer Portal session. Returns the URL."""
    customer_id = await ensure_stripe_customer(tenant)
    s = _stripe()
    session = await asyncio.to_thread(
        s.billing_portal.Session.create,
        customer=customer_id,
        return_url=return_url,
    )
    return session["url"]


# ── Subscription sync ─────────────────────────────────────────────────────────

async def sync_subscription(tenant, stripe_subscription_id: str) -> None:
    """
    Fetch the Stripe Subscription and sync key fields to our Tenant document.
    Called by webhook handlers after any subscription-changing event.
    """
    from app.models.tenant import TenantPlan, TenantStatus

    s = _stripe()
    sub = await asyncio.to_thread(s.Subscription.retrieve, stripe_subscription_id)

    tenant.stripe_subscription_id = sub["id"]
    tenant.stripe_subscription_status = sub["status"]
    tenant.cancel_at_period_end = bool(sub.get("cancel_at_period_end", False))

    period_end = sub.get("current_period_end")
    if period_end:
        tenant.current_period_end = datetime.utcfromtimestamp(period_end)

    # Map Stripe price → our plan enum
    items = sub.get("items", {}).get("data", [])
    if items:
        price_id = items[0]["price"]["id"]
        plan_name = _price_to_plan().get(price_id)
        if plan_name:
            tenant.plan = TenantPlan(plan_name)

    # Reflect Stripe status in our tenant status
    if sub["status"] == "active":
        tenant.status = TenantStatus.ACTIVE
    elif sub["status"] in ("past_due", "unpaid"):
        # Keep visible but flag as past_due so UI can warn
        tenant.stripe_subscription_status = sub["status"]
    elif sub["status"] in ("canceled", "cancelled"):
        tenant.status = TenantStatus.CANCELLED
        tenant.plan = TenantPlan.FREE

    await tenant.save()
    logger.info(
        "Synced subscription %s for tenant %s → plan=%s status=%s",
        sub["id"], tenant.slug, tenant.plan, sub["status"],
    )
