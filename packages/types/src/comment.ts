import type { UserSummary } from './user';

export interface Comment {
  id: string;
  ticketId: string;
  tenantId: string;
  author: UserSummary;
  body: string; // HTML from TipTap
  bodyPlain: string; // stripped plain text for search/preview
  isInternal: boolean; // internal note vs customer-visible
  attachments: Array<{
    id: string;
    filename: string;
    contentType: string;
    sizeBytes: number;
    url: string;
    thumbnailUrl?: string;
  }>;
  mentions: string[]; // user IDs mentioned with @
  isEdited: boolean;
  editedAt?: string;
  parentId?: string; // for threaded replies
  reactions: CommentReaction[];
  createdAt: string;
  updatedAt: string;
}

export interface CommentReaction {
  emoji: string;
  count: number;
  by: string[]; // user IDs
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
