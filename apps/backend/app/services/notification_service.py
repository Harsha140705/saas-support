"""Notification service — create in-app + push notifications."""
from __future__ import annotations

from typing import Optional

from app.models.notification import Notification, NotificationType
from app.models.ticket import Ticket


class NotificationService:
    async def create_notification(
        self,
        tenant_id: str,
        user_id: str,
        n_type: NotificationType,
        title: str,
        message: str,
        ticket: Optional[Ticket] = None,
        action_url: Optional[str] = None,
        metadata: Optional[dict] = None,
    ) -> Notification:
        from beanie import PydanticObjectId

        notif = Notification(
            tenant_id=PydanticObjectId(tenant_id),
            user_id=PydanticObjectId(user_id),
            type=n_type,
            title=title,
            message=message,
            ticket_id=ticket.id if ticket else None,
            ticket_number=ticket.number if ticket else None,
            ticket_subject=ticket.subject if ticket else None,
            action_url=action_url,
            metadata=metadata or {},
        )
        await notif.insert()

        # Broadcast via WebSocket for real-time badge update
        try:
            from app.websocket.manager import ws_manager
            await ws_manager.send_to_user(
                user_id=user_id,
                event="notification.new",
                payload={
                    "id": str(notif.id),
                    "type": n_type.value,
                    "title": title,
                    "message": message,
                    "ticket_id": str(ticket.id) if ticket else None,
                    "ticket_number": ticket.number if ticket else None,
                },
            )
        except Exception:
            pass

        return notif

    async def notify_agents(
        self,
        tenant_id: str,
        n_type: NotificationType,
        title: str,
        message: str,
        ticket: Optional[Ticket] = None,
        exclude_user_ids: Optional[list] = None,
    ) -> None:
        """Notify all agents and supervisors in a tenant."""
        from beanie import PydanticObjectId
        from app.models.user import User, UserRole, UserStatus

        exclude = {str(uid) for uid in (exclude_user_ids or [])}
        agents = await User.find({
            "tenant_id": PydanticObjectId(tenant_id),
            "role": {"$in": [UserRole.AGENT.value, UserRole.SUPERVISOR.value, UserRole.ADMIN.value]},
            "status": UserStatus.ACTIVE.value,
        }).to_list()

        for agent in agents:
            if str(agent.id) not in exclude:
                await self.create_notification(
                    tenant_id=tenant_id,
                    user_id=str(agent.id),
                    n_type=n_type,
                    title=title,
                    message=message,
                    ticket=ticket,
                )


notification_service = NotificationService()
