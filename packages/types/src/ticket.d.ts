import type { UserSummary } from './user';
export declare enum TicketStatus {
    Open = "open",
    Pending = "pending",
    InProgress = "in_progress",
    OnHold = "on_hold",
    Resolved = "resolved",
    Closed = "closed",
    Reopened = "reopened"
}
export declare enum TicketPriority {
    Low = "low",
    Medium = "medium",
    High = "high",
    Urgent = "urgent",
    Critical = "critical"
}
export declare enum TicketChannel {
    Email = "email",
    Portal = "portal",
    Api = "api",
    Chat = "chat",
    Phone = "phone",
    Social = "social"
}
export interface Attachment {
    id: string;
    filename: string;
    contentType: string;
    sizeBytes: number;
    url: string;
    s3Key: string;
    uploadedBy: string;
    uploadedAt: string;
    thumbnailUrl?: string;
}
export interface SlaState {
    policyId: string;
    policyName: string;
    firstResponseDueAt: string;
    resolutionDueAt: string;
    firstResponseBreachedAt?: string;
    resolutionBreachedAt?: string;
    isFirstResponseBreached: boolean;
    isResolutionBreached: boolean;
    pausedAt?: string;
    totalPausedMs: number;
}
export interface CsatResponse {
    score: 1 | 2 | 3 | 4 | 5;
    comment?: string;
    submittedAt: string;
}
export interface Ticket {
    id: string;
    number: number;
    tenantId: string;
    subject: string;
    description: string;
    status: TicketStatus;
    priority: TicketPriority;
    channel: TicketChannel;
    category?: string;
    tags: string[];
    reporter: UserSummary;
    assignee?: UserSummary;
    teamId?: string;
    teamName?: string;
    attachments: Attachment[];
    sla?: SlaState;
    csat?: CsatResponse;
    firstResponseAt?: string;
    resolvedAt?: string;
    closedAt?: string;
    lastCustomerActivityAt?: string;
    lastAgentActivityAt?: string;
    commentCount: number;
    internalNoteCount: number;
    isStarred: boolean;
    isMergedInto?: string;
    mergedTicketIds: string[];
    customFields: Record<string, string | number | boolean>;
    metadata: Record<string, string>;
    createdAt: string;
    updatedAt: string;
}
export interface TicketSummary {
    id: string;
    number: number;
    tenantId: string;
    subject: string;
    status: TicketStatus;
    priority: TicketPriority;
    category?: string;
    tags: string[];
    reporter: UserSummary;
    assignee?: UserSummary;
    teamId?: string;
    sla?: Pick<SlaState, 'resolutionDueAt' | 'isResolutionBreached' | 'isFirstResponseBreached'>;
    commentCount: number;
    createdAt: string;
    updatedAt: string;
}
export interface TicketCreateInput {
    subject: string;
    description: string;
    priority: TicketPriority;
    category?: string;
    tags?: string[];
    assigneeId?: string;
    teamId?: string;
    channel?: TicketChannel;
    attachmentIds?: string[];
    customFields?: Record<string, string | number | boolean>;
}
export interface TicketUpdateInput {
    subject?: string;
    description?: string;
    status?: TicketStatus;
    priority?: TicketPriority;
    category?: string;
    tags?: string[];
    assigneeId?: string | null;
    teamId?: string | null;
    customFields?: Record<string, string | number | boolean>;
}
export interface BulkTicketAction {
    ticketIds: string[];
    action: 'assign' | 'unassign' | 'status' | 'priority' | 'tag' | 'delete' | 'merge';
    payload?: {
        assigneeId?: string;
        teamId?: string;
        status?: TicketStatus;
        priority?: TicketPriority;
        tags?: string[];
        mergeIntoId?: string;
    };
}
export interface TicketFilters {
    status?: TicketStatus[];
    priority?: TicketPriority[];
    category?: string[];
    assigneeId?: string[];
    teamId?: string[];
    tags?: string[];
    search?: string;
    isOverdue?: boolean;
    isMine?: boolean;
    dateFrom?: string;
    dateTo?: string;
    channel?: TicketChannel[];
}
//# sourceMappingURL=ticket.d.ts.map