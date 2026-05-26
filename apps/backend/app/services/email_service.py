"""Email service — SendGrid integration with template helpers."""
from __future__ import annotations

import logging
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)


class EmailService:
    def __init__(self) -> None:
        self._client = None
        if settings.SENDGRID_API_KEY:
            try:
                from sendgrid import SendGridAPIClient
                self._client = SendGridAPIClient(settings.SENDGRID_API_KEY)
            except ImportError:
                logger.warning("sendgrid package not installed — email sending disabled")

    async def _send(self, to_email: str, subject: str, html_content: str) -> None:
        if not self._client:
            logger.info("[EMAIL STUB] To: %s | Subject: %s", to_email, subject)
            return
        try:
            from sendgrid.helpers.mail import Mail
            message = Mail(
                from_email=(settings.SENDGRID_FROM_EMAIL, settings.SENDGRID_FROM_NAME),
                to_emails=to_email,
                subject=subject,
                html_content=html_content,
            )
            self._client.send(message)
        except Exception as e:
            logger.error("Failed to send email to %s: %s", to_email, str(e))

    async def send_welcome_email(
        self, to_email: str, user_name: str, tenant_name: str, verification_token: str
    ) -> None:
        subject = f"Welcome to {tenant_name} Support!"
        html = f"""
        <h2>Welcome, {user_name}!</h2>
        <p>Your <strong>{tenant_name}</strong> support account has been created.</p>
        <p><a href="{settings.FRONTEND_URL}/auth/verify-email?token={verification_token}">Verify your email</a></p>
        """
        await self._send(to_email, subject, html)

    async def send_password_reset_email(self, to_email: str, user_name: str, reset_token: str) -> None:
        subject = "Password Reset Request"
        html = f"""
        <h2>Hello, {user_name}</h2>
        <p>Click below to reset your password (expires in 15 minutes):</p>
        <p><a href="{settings.FRONTEND_URL}/auth/reset-password?token={reset_token}">Reset Password</a></p>
        <p>If you didn't request this, ignore this email.</p>
        """
        await self._send(to_email, subject, html)

    async def send_invite_email(
        self, to_email: str, tenant_name: str, invited_by_name: str, temp_password: str
    ) -> None:
        subject = f"You've been invited to {tenant_name} Support"
        html = f"""
        <h2>You've been invited!</h2>
        <p><strong>{invited_by_name}</strong> has invited you to join <strong>{tenant_name}</strong> Support.</p>
        <p>Your temporary password: <code>{temp_password}</code></p>
        <p><a href="http://localhost:3000/login">Log in now</a> and change your password.</p>
        """
        await self._send(to_email, subject, html)

    async def send_sla_breach_alert(
        self,
        to_email: str,
        ticket_number: int,
        ticket_subject: str,
        breach_type: str,
    ) -> None:
        subject = f"SLA Breach Alert — Ticket #{ticket_number}"
        html = f"""
        <h2>⚠️ SLA Breach Detected</h2>
        <p>Ticket <strong>#{ticket_number}</strong>: {ticket_subject}</p>
        <p>Breached: <strong>{breach_type}</strong></p>
        """
        await self._send(to_email, subject, html)

    async def send_csat_survey(
        self, to_email: str, ticket_number: int, ticket_subject: str, ticket_id: str
    ) -> None:
        subject = f"How did we do? — Ticket #{ticket_number}"
        base_url = "http://localhost:3000"
        html = f"""
        <h2>How satisfied were you with our support?</h2>
        <p>Ticket: {ticket_subject}</p>
        <p>
          <a href="{base_url}/csat/{ticket_id}/1">⭐ Terrible</a> &nbsp;
          <a href="{base_url}/csat/{ticket_id}/2">⭐⭐ Poor</a> &nbsp;
          <a href="{base_url}/csat/{ticket_id}/3">⭐⭐⭐ Okay</a> &nbsp;
          <a href="{base_url}/csat/{ticket_id}/4">⭐⭐⭐⭐ Good</a> &nbsp;
          <a href="{base_url}/csat/{ticket_id}/5">⭐⭐⭐⭐⭐ Excellent</a>
        </p>
        """
        await self._send(to_email, subject, html)


email_service = EmailService()
