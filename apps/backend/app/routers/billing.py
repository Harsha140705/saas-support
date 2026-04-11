"""
Billing router — Stripe Checkout, Customer Portal, subscription status, webhook.

Mount points (registered in main.py):
    admin_billing_router → /api/v1/admin/billing/*   (requires auth)
    webhook_router       → /api/v1/billing/webhook    (public, Stripe-signed)
"""
from __future__ import annotations

import logging

from beanie import PydanticObjectId
from fastapi import APIRouter, HTTPException, Request, status

from app.core.config import settings
from app.core.dependencies import CurrentTenant, require_admin
from app.models.tenant import Tenant, TenantPlan, TenantStatus
from app.schemas.billing import CheckoutRequest
from app.schemas.common import ok

logger = logging.getLogger(__name__)

# ─── Authenticated admin billing endpoints ────────────────────────────────────

admin_billing_router = APIRouter(prefix="/billing", dependencies=[require_admin()])


def _subscription_out(tenant: Tenant) -> dict:
    return {
        "plan":                      tenant.plan.value,
        "status":                    tenant.status.value,
        "stripe_customer_id":        tenant.stripe_customer_id,
        "stripe_subscription_id":    tenant.stripe_subscription_id,
        "stripe_subscription_status": tenant.stripe_subscription_status,
        "current_period_end":        tenant.current_period_end.isoformat() if tenant.current_period_end else None,
        "cancel_at_period_end":      tenant.cancel_at_period_end,
        "trial_ends_at":             tenant.trial_ends_at.isoformat() if tenant.trial_ends_at else None,
        "stripe_configured":         bool(settings.STRIPE_SECRET_KEY),
    }


@admin_billing_router.get("/subscription")
async def get_subscription(tenant: CurrentTenant) -> dict:
    """Return the current subscription status for the tenant."""
    return ok(_subscription_out(tenant))


@admin_billing_router.post("/checkout", status_code=status.HTTP_200_OK)
async def create_checkout_session(
    body: CheckoutRequest,
    request: Request,
    tenant: CurrentTenant,
) -> dict:
    """
    Create a Stripe Checkout Session and return the redirect URL.

    The frontend redirects the user to Stripe; on success Stripe redirects
    back to success_url (or STRIPE_SUCCESS_URL env default).
    """
    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(status_code=503, detail="Stripe billing is not configured on this server.")

    origin = request.headers.get("origin", "http://localhost:3000")
    success_url = body.success_url or f"{origin}/settings?billing=success&plan={body.plan}"
    cancel_url  = body.cancel_url  or f"{origin}/settings?billing=cancelled"

    try:
        from app.services.billing_service import create_checkout_session as _checkout
        url = await _checkout(tenant, body.plan, success_url, cancel_url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.exception("Stripe checkout error for tenant %s", tenant.slug)
        raise HTTPException(status_code=502, detail=f"Stripe error: {exc}")

    return ok({"url": url})


@admin_billing_router.post("/portal", status_code=status.HTTP_200_OK)
async def create_portal_session(request: Request, tenant: CurrentTenant) -> dict:
    """
    Create a Stripe Customer Portal session and return the redirect URL.
    Lets the tenant manage invoices, payment method, and cancel.
    """
    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(status_code=503, detail="Stripe billing is not configured on this server.")
    if not tenant.stripe_customer_id:
        raise HTTPException(
            status_code=400,
            detail="No active subscription found. Subscribe to a plan first.",
        )

    origin = request.headers.get("origin", "http://localhost:3000")
    return_url = f"{origin}/settings"

    try:
        from app.services.billing_service import create_portal_session as _portal
        url = await _portal(tenant, return_url)
    except Exception as exc:
        logger.exception("Stripe portal error for tenant %s", tenant.slug)
        raise HTTPException(status_code=502, detail=f"Stripe error: {exc}")

    return ok({"url": url})


# ─── Public Stripe webhook ────────────────────────────────────────────────────

webhook_router = APIRouter()


@webhook_router.post("/webhook", status_code=status.HTTP_200_OK, include_in_schema=False)
async def stripe_webhook(request: Request) -> dict:
    """
    Receive and process Stripe webhook events.

    CRITICAL: read raw bytes BEFORE any JSON parsing — Stripe verifies the
    exact byte sequence with HMAC-SHA256.
    """
    if not settings.STRIPE_WEBHOOK_SECRET:
        raise HTTPException(status_code=503, detail="Stripe webhook secret is not configured.")

    try:
        import stripe
    except ImportError:
        raise HTTPException(status_code=503, detail="stripe package is not installed.")

    payload    = await request.body()
    sig_header = request.headers.get("stripe-signature", "")

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except stripe.error.SignatureVerificationError:
        logger.warning("Stripe webhook signature verification failed")
        raise HTTPException(status_code=400, detail="Invalid webhook signature.")
    except Exception as exc:
        logger.exception("Error constructing Stripe event")
        raise HTTPException(status_code=400, detail=str(exc))

    await _handle_event(event)
    return {"received": True}


# ─── Event handlers ───────────────────────────────────────────────────────────

async def _handle_event(event: dict) -> None:
    event_type = event["type"]
    data       = event["data"]["object"]
    logger.info("Stripe event received: %s  id=%s", event_type, event.get("id"))

    try:
        if event_type == "checkout.session.completed":
            await _on_checkout_completed(data)
        elif event_type in ("invoice.payment_succeeded", "invoice.paid"):
            await _on_invoice_paid(data)
        elif event_type == "invoice.payment_failed":
            await _on_invoice_failed(data)
        elif event_type == "customer.subscription.updated":
            await _on_subscription_updated(data)
        elif event_type == "customer.subscription.deleted":
            await _on_subscription_deleted(data)
        else:
            logger.debug("Unhandled Stripe event type: %s", event_type)
    except Exception:
        logger.exception("Error handling Stripe event %s", event_type)


async def _by_customer(customer_id: str):
    return await Tenant.find_one({"stripe_customer_id": customer_id})


async def _by_tenant_id(tenant_id: str):
    try:
        return await Tenant.get(PydanticObjectId(tenant_id))
    except Exception:
        return None


async def _on_checkout_completed(session: dict) -> None:
    subscription_id = session.get("subscription")
    if not subscription_id:
        return

    metadata  = session.get("metadata") or {}
    tenant_id = metadata.get("tenant_id")

    tenant = await _by_tenant_id(tenant_id) if tenant_id else None
    if not tenant:
        customer_id = session.get("customer")
        tenant = await _by_customer(customer_id) if customer_id else None

    if not tenant:
        logger.warning("checkout.session.completed: tenant not found for session %s", session.get("id"))
        return

    from app.services.billing_service import sync_subscription
    await sync_subscription(tenant, subscription_id)
    logger.info("Checkout complete — tenant %s subscribed to %s", tenant.slug, subscription_id)


async def _on_invoice_paid(invoice: dict) -> None:
    subscription_id = invoice.get("subscription")
    customer_id     = invoice.get("customer")
    if not subscription_id or not customer_id:
        return

    tenant = await _by_customer(customer_id)
    if not tenant:
        return

    from app.services.billing_service import sync_subscription
    await sync_subscription(tenant, subscription_id)


async def _on_invoice_failed(invoice: dict) -> None:
    customer_id = invoice.get("customer")
    tenant = await _by_customer(customer_id) if customer_id else None
    if not tenant:
        return

    tenant.stripe_subscription_status = "past_due"
    await tenant.save()
    logger.warning("Payment failed — tenant %s marked as past_due", tenant.slug)

    # Optionally trigger an in-app notification to the tenant admin here


async def _on_subscription_updated(subscription: dict) -> None:
    customer_id = subscription.get("customer")
    tenant = await _by_customer(customer_id) if customer_id else None
    if not tenant:
        return

    from app.services.billing_service import sync_subscription
    await sync_subscription(tenant, subscription["id"])


async def _on_subscription_deleted(subscription: dict) -> None:
    customer_id = subscription.get("customer")
    tenant = await _by_customer(customer_id) if customer_id else None
    if not tenant:
        return

    tenant.plan                      = TenantPlan.FREE
    tenant.status                    = TenantStatus.CANCELLED
    tenant.stripe_subscription_status = "canceled"
    tenant.stripe_subscription_id    = None
    tenant.current_period_end        = None
    tenant.cancel_at_period_end      = False
    await tenant.save()
    logger.info("Subscription cancelled — tenant %s downgraded to free plan", tenant.slug)
