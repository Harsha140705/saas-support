import type { UserSummary } from './user';
import type { TicketStatus, TicketPriority } from './ticket';
export declare enum EventType {
    Created = "created",
    StatusChanged = "status_changed",
    PriorityChanged = "priority_changed",
    AssigneeChanged = "assignee_changed",
    TeamChanged = "team_changed",
    CategoryChanged = "category_changed",
    TagsChanged = "tags_changed",
    SlaBreached = "sla_breached",
    SlaPaused = "sla_paused",
    SlaResumed = "sla_resumed",
    AttachmentAdded = "attachment_added",
    AttachmentRemoved = "attachment_removed",
    Merged = "merged",
    TicketSplit = "ticket_split",
    Reopened = "reopened",
    SubjectChanged = "subject_changed",
    CustomFieldChanged = "custom_field_changed",
    Snoozed = "snoozed",
    SnoozedExpired = "snooze_expired"
}
export interface StatusChangedPayload {
    from: TicketStatus;
    to: TicketStatus;
}
export interface PriorityChangedPayload {
    from: TicketPriority;
    to: TicketPriority;
}
export interface AssigneeChangedPayload {
    from?: UserSummary;
    to?: UserSummary;
}
export interface TeamChangedPayload {
    fromId?: string;
    fromName?: string;
    toId?: string;
    toName?: string;
}
export interface TagsChangedPayload {
    added: string[];
    removed: string[];
}
export interface MergedPayload {
    mergedIntoId: string;
    mergedIntoNumber: number;
}
export type EventPayload = StatusChangedPayload | PriorityChangedPayload | AssigneeChangedPayload | TeamChangedPayload | TagsChangedPayload | MergedPayload | Record<string, unknown>;
export interface TicketEvent {
    id: string;
    ticketId: string;
    tenantId: string;
    type: EventType;
    actor: UserSummary;
    payload: EventPayload;
    createdAt: string;
}
//# sourceMappingURL=event.d.ts.map