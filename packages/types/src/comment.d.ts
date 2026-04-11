import type { UserSummary } from './user';
export interface Comment {
    id: string;
    ticketId: string;
    tenantId: string;
    author: UserSummary;
    body: string;
    bodyPlain: string;
    isInternal: boolean;
    attachments: Array<{
        id: string;
        filename: string;
        contentType: string;
        sizeBytes: number;
        url: string;
        thumbnailUrl?: string;
    }>;
    mentions: string[];
    isEdited: boolean;
    editedAt?: string;
    parentId?: string;
    reactions: CommentReaction[];
    createdAt: string;
    updatedAt: string;
}
export interface CommentReaction {
    emoji: string;
    count: number;
    by: string[];
}
export interface CommentCreateInput {
    body: string;
    isInternal?: boolean;
    attachmentIds?: string[];
    mentions?: string[];
    parentId?: string;
}
export interface CommentUpdateInput {
    body: string;
}
//# sourceMappingURL=comment.d.ts.map