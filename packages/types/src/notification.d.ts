export declare enum NotificationType {
    TicketAssigned = "ticket_assigned",
    TicketUpdated = "ticket_updated",
    CommentAdded = "comment_added",
    InternalNoteAdded = "internal_note_added",
    Mentioned = "mentioned",
    SlaWarning = "sla_warning",
    SlaBreach = "sla_breach",
    TicketResolved = "ticket_resolved",
    TicketReopened = "ticket_reopened",
    TeamMention = "team_mention",
    DigestReady = "digest_ready",
    SystemAlert = "system_alert"
}
export interface Notification {
    id: string;
    tenantId: string;
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    isRead: boolean;
    readAt?: string;
    ticketId?: string;
    ticketNumber?: number;
    ticketSubject?: string;
    actionUrl?: string;
    metadata: Record<string, string>;
    createdAt: string;
}
export interface NotificationSummary {
    unreadCount: number;
    totalCount: number;
}
export interface NotificationUpdateInput {
    isRead: boolean;
}
export interface MarkAllReadInput {
    tenantId: string;
    beforeDate?: string;
}
//# sourceMappingURL=notification.d.ts.map