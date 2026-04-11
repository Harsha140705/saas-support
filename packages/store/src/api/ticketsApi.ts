import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import type { RootState } from '../store';
import type {
  ApiResponse,
  PaginatedResponse,
  Ticket,
  TicketSummary,
  TicketCreateInput,
  TicketUpdateInput,
  BulkTicketAction,
  TicketFilters,
  Comment,
  CommentCreateInput,
  CommentUpdateInput,
  Attachment,
  PresignedUrlResponse,
  PaginationParams,
} from '@support/types';

export const ticketsApi = createApi({
  reducerPath: 'ticketsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000/api/v1',
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.auth.accessToken;
      const tenantId = state.auth.tenantId;

      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (tenantId) {
        headers.set('X-Tenant-ID', tenantId);
      }
      return headers;
    },
  }),
  tagTypes: ['Ticket', 'TicketList', 'Comment', 'Attachment'],
  endpoints: (builder) => ({
    // ─── List tickets (paginated + filtered) ──────────────────────
    getTickets: builder.query<
      PaginatedResponse<TicketSummary>,
      PaginationParams & TicketFilters & { tenantId: string }
    >({
      query: ({ tenantId, page = 1, pageSize = 25, sortBy = 'createdAt', sortOrder = 'desc', ...filters }) => ({
        url: '/tickets',
        params: {
          page,
          page_size: pageSize,
          sort_by: sortBy,
          sort_order: sortOrder,
          tenant_id: tenantId,
          ...filters,
        },
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: 'Ticket' as const, id })),
              { type: 'TicketList', id: 'LIST' },
            ]
          : [{ type: 'TicketList', id: 'LIST' }],
    }),

    // ─── Get single ticket ────────────────────────────────────────
    getTicket: builder.query<ApiResponse<Ticket>, { id: string; tenantId: string }>({
      query: ({ id, tenantId }) => ({
        url: `/tickets/${id}`,
        params: { tenant_id: tenantId },
      }),
      providesTags: (_result, _error, { id }) => [{ type: 'Ticket', id }],
    }),

    // ─── Create ticket ────────────────────────────────────────────
    createTicket: builder.mutation<ApiResponse<Ticket>, { data: TicketCreateInput; tenantId: string }>({
      query: ({ data, tenantId }) => ({
        url: '/tickets',
        method: 'POST',
        body: { ...data, tenant_id: tenantId },
      }),
      invalidatesTags: [{ type: 'TicketList', id: 'LIST' }],
    }),

    // ─── Update ticket ────────────────────────────────────────────
    updateTicket: builder.mutation<
      ApiResponse<Ticket>,
      { id: string; data: TicketUpdateInput; tenantId: string }
    >({
      query: ({ id, data, tenantId }) => ({
        url: `/tickets/${id}`,
        method: 'PATCH',
        body: data,
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Ticket', id },
        { type: 'TicketList', id: 'LIST' },
      ],
    }),

    // ─── Delete ticket ────────────────────────────────────────────
    deleteTicket: builder.mutation<ApiResponse<null>, { id: string; tenantId: string }>({
      query: ({ id, tenantId }) => ({
        url: `/tickets/${id}`,
        method: 'DELETE',
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Ticket', id },
        { type: 'TicketList', id: 'LIST' },
      ],
    }),

    // ─── Bulk actions ─────────────────────────────────────────────
    bulkUpdateTickets: builder.mutation<
      ApiResponse<{ affected: number }>,
      { action: BulkTicketAction; tenantId: string }
    >({
      query: ({ action, tenantId }) => ({
        url: '/tickets/bulk',
        method: 'POST',
        body: { ...action, tenant_id: tenantId },
      }),
      invalidatesTags: [{ type: 'TicketList', id: 'LIST' }],
    }),

    // ─── Assign ticket ────────────────────────────────────────────
    assignTicket: builder.mutation<
      ApiResponse<Ticket>,
      { ticketId: string; assigneeId: string | null; tenantId: string }
    >({
      query: ({ ticketId, assigneeId, tenantId }) => ({
        url: `/tickets/${ticketId}/assign`,
        method: 'POST',
        body: { assignee_id: assigneeId, tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { ticketId }) => [
        { type: 'Ticket', id: ticketId },
        { type: 'TicketList', id: 'LIST' },
      ],
    }),

    // ─── Change ticket status ─────────────────────────────────────
    changeTicketStatus: builder.mutation<
      ApiResponse<Ticket>,
      { ticketId: string; status: string; tenantId: string; note?: string }
    >({
      query: ({ ticketId, status, tenantId, note }) => ({
        url: `/tickets/${ticketId}/status`,
        method: 'POST',
        body: { status, tenant_id: tenantId, note },
      }),
      invalidatesTags: (_result, _error, { ticketId }) => [
        { type: 'Ticket', id: ticketId },
        { type: 'TicketList', id: 'LIST' },
      ],
    }),

    // ─── Snooze ticket ────────────────────────────────────────────
    snoozeTicket: builder.mutation<
      ApiResponse<Ticket>,
      { ticketId: string; snoozeUntil: string; tenantId: string }
    >({
      query: ({ ticketId, snoozeUntil, tenantId }) => ({
        url: `/tickets/${ticketId}/snooze`,
        method: 'POST',
        body: { snooze_until: snoozeUntil, tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { ticketId }) => [{ type: 'Ticket', id: ticketId }],
    }),

    // ─── Merge tickets ────────────────────────────────────────────
    mergeTickets: builder.mutation<
      ApiResponse<Ticket>,
      { sourceId: string; targetId: string; tenantId: string }
    >({
      query: ({ sourceId, targetId, tenantId }) => ({
        url: `/tickets/${sourceId}/merge`,
        method: 'POST',
        body: { target_id: targetId, tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { sourceId, targetId }) => [
        { type: 'Ticket', id: sourceId },
        { type: 'Ticket', id: targetId },
        { type: 'TicketList', id: 'LIST' },
      ],
    }),

    // ─── Get ticket comments ──────────────────────────────────────
    getComments: builder.query<ApiResponse<Comment[]>, { ticketId: string; tenantId: string }>({
      query: ({ ticketId, tenantId }) => ({
        url: `/tickets/${ticketId}/comments`,
        params: { tenant_id: tenantId },
      }),
      providesTags: (_result, _error, { ticketId }) => [{ type: 'Comment', id: ticketId }],
    }),

    // ─── Add comment ─────────────────────────────────────────────
    addComment: builder.mutation<
      ApiResponse<Comment>,
      { ticketId: string; data: CommentCreateInput; tenantId: string }
    >({
      query: ({ ticketId, data, tenantId }) => ({
        url: `/tickets/${ticketId}/comments`,
        method: 'POST',
        body: { ...data, tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { ticketId }) => [{ type: 'Comment', id: ticketId }],
    }),

    // ─── Update comment ───────────────────────────────────────────
    updateComment: builder.mutation<
      ApiResponse<Comment>,
      { ticketId: string; commentId: string; data: CommentUpdateInput; tenantId: string }
    >({
      query: ({ ticketId, commentId, data, tenantId }) => ({
        url: `/tickets/${ticketId}/comments/${commentId}`,
        method: 'PATCH',
        body: data,
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { ticketId }) => [{ type: 'Comment', id: ticketId }],
    }),

    // ─── Delete comment ───────────────────────────────────────────
    deleteComment: builder.mutation<
      ApiResponse<null>,
      { ticketId: string; commentId: string; tenantId: string }
    >({
      query: ({ ticketId, commentId, tenantId }) => ({
        url: `/tickets/${ticketId}/comments/${commentId}`,
        method: 'DELETE',
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { ticketId }) => [{ type: 'Comment', id: ticketId }],
    }),

    // ─── Get presigned URL for attachment upload ──────────────────
    getAttachmentUploadUrl: builder.mutation<
      ApiResponse<PresignedUrlResponse>,
      { ticketId: string; filename: string; contentType: string; tenantId: string }
    >({
      query: ({ ticketId, filename, contentType, tenantId }) => ({
        url: `/tickets/${ticketId}/attachments/presign`,
        method: 'POST',
        body: { filename, content_type: contentType, tenant_id: tenantId },
      }),
    }),

    // ─── Confirm attachment upload ────────────────────────────────
    confirmAttachment: builder.mutation<
      ApiResponse<Attachment>,
      { ticketId: string; fileId: string; tenantId: string }
    >({
      query: ({ ticketId, fileId, tenantId }) => ({
        url: `/tickets/${ticketId}/attachments/${fileId}/confirm`,
        method: 'POST',
        body: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { ticketId }) => [{ type: 'Attachment', id: ticketId }],
    }),

    // ─── Delete attachment ────────────────────────────────────────
    deleteAttachment: builder.mutation<
      ApiResponse<null>,
      { ticketId: string; attachmentId: string; tenantId: string }
    >({
      query: ({ ticketId, attachmentId, tenantId }) => ({
        url: `/tickets/${ticketId}/attachments/${attachmentId}`,
        method: 'DELETE',
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { ticketId }) => [{ type: 'Attachment', id: ticketId }],
    }),

    // ─── Search tickets (for command palette / duplicate suggestions) ──
    searchTickets: builder.query<
      ApiResponse<TicketSummary[]>,
      { query: string; tenantId: string; limit?: number }
    >({
      query: ({ query, tenantId, limit = 10 }) => ({
        url: '/tickets/search',
        params: { q: query, tenant_id: tenantId, limit },
      }),
      providesTags: [{ type: 'TicketList', id: 'SEARCH' }],
    }),
  }),
});

export const {
  useGetTicketsQuery,
  useGetTicketQuery,
  useCreateTicketMutation,
  useUpdateTicketMutation,
  useDeleteTicketMutation,
  useBulkUpdateTicketsMutation,
  useAssignTicketMutation,
  useChangeTicketStatusMutation,
  useSnoozeTicketMutation,
  useMergeTicketsMutation,
  useGetCommentsQuery,
  useAddCommentMutation,
  useUpdateCommentMutation,
  useDeleteCommentMutation,
  useGetAttachmentUploadUrlMutation,
  useConfirmAttachmentMutation,
  useDeleteAttachmentMutation,
  useSearchTicketsQuery,
  useLazySearchTicketsQuery,
} = ticketsApi;
