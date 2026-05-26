import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../store';
import type {
  Ticket,
  TicketStatus,
  TicketPriority,
  Comment,
  PaginatedResponse,
  ApiResponse,
} from '@support/types';

export interface ListTicketsParams {
  page?: number;
  page_size?: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  assignee_id?: string;
  team_id?: string;
  q?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface CreateTicketPayload {
  subject: string;
  description: string;
  priority: TicketPriority;
  category?: string;
  tags?: string[];
  assignee_id?: string;
  team_id?: string;
  requester_name?: string;
  requester_email?: string;
  requester_phone?: string;
}

export interface UpdateTicketPayload {
  subject?: string;
  description?: string;
  priority?: TicketPriority;
  status?: TicketStatus;
  assignee_id?: string | null;
  team_id?: string | null;
  tags?: string[];
  category?: string;
  snooze_until?: string | null;
}

export interface AddCommentPayload {
  body: string;
  is_internal?: boolean;
  parent_id?: string;
}

const apiBase =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000';

export const ticketsApi = createApi({
  reducerPath: 'ticketsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${apiBase}/api/v1`,
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.auth.accessToken;
      const tenantId = state.auth.tenantId;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      if (tenantId) headers.set('X-Tenant-ID', tenantId);
      return headers;
    },
  }),
  tagTypes: ['Ticket', 'Comment'],
  endpoints: (builder) => ({
    listTickets: builder.query<PaginatedResponse<Ticket>, ListTicketsParams>({
      query: (params) => ({ url: '/tickets', params }),
      providesTags: (result) =>
        result
          ? [...result.data.map(({ id }) => ({ type: 'Ticket' as const, id })), { type: 'Ticket', id: 'LIST' }]
          : [{ type: 'Ticket', id: 'LIST' }],
    }),

    getTicket: builder.query<ApiResponse<Ticket>, string>({
      query: (id) => `/tickets/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Ticket', id }],
    }),

    createTicket: builder.mutation<ApiResponse<Ticket>, CreateTicketPayload>({
      query: (body) => ({ url: '/tickets', method: 'POST', body }),
      invalidatesTags: [{ type: 'Ticket', id: 'LIST' }],
    }),

    updateTicket: builder.mutation<ApiResponse<Ticket>, { id: string; body: UpdateTicketPayload }>({
      query: ({ id, body }) => ({ url: `/tickets/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Ticket', id }, { type: 'Ticket', id: 'LIST' }],
    }),

    changeStatus: builder.mutation<ApiResponse<Ticket>, { id: string; status: TicketStatus; note?: string }>({
      query: ({ id, status, note }) => ({
        url: `/tickets/${id}/status`,
        method: 'POST',
        body: { status, note },
      }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Ticket', id }, { type: 'Ticket', id: 'LIST' }],
    }),

    assignTicket: builder.mutation<ApiResponse<Ticket>, { id: string; assignee_id: string | null; team_id?: string | null }>({
      query: ({ id, ...body }) => ({ url: `/tickets/${id}/assign`, method: 'POST', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Ticket', id }],
    }),

    deleteTicket: builder.mutation<ApiResponse<void>, string>({
      query: (id) => ({ url: `/tickets/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Ticket', id: 'LIST' }],
    }),

    bulkAction: builder.mutation<ApiResponse<{ updated: number }>, { ids: string[]; action: string; value?: unknown }>({
      query: (body) => ({ url: '/tickets/bulk', method: 'POST', body }),
      invalidatesTags: [{ type: 'Ticket', id: 'LIST' }],
    }),

    getComments: builder.query<ApiResponse<Comment[]>, string>({
      query: (ticketId) => `/tickets/${ticketId}/comments`,
      providesTags: (_r, _e, ticketId) => [{ type: 'Comment', id: ticketId }],
    }),

    addComment: builder.mutation<ApiResponse<Comment>, { ticketId: string; body: AddCommentPayload }>({
      query: ({ ticketId, body }) => ({
        url: `/tickets/${ticketId}/comments`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_r, _e, { ticketId }) => [{ type: 'Comment', id: ticketId }],
    }),

    getPresignedUrl: builder.mutation<
      ApiResponse<{ upload_url: string; key: string; file_id: string; expires_at: string }>,
      { ticketId: string; filename: string; content_type: string }
    >({
      query: ({ ticketId, filename, content_type }) => ({
        url: `/tickets/${ticketId}/attachments/presign`,
        method: 'POST',
        body: { filename, content_type },
      }),
    }),

    confirmAttachment: builder.mutation<
      ApiResponse<Record<string, unknown>>,
      { ticketId: string; fileId: string }
    >({
      query: ({ ticketId, fileId }) => ({
        url: `/tickets/${ticketId}/attachments/${fileId}/confirm`,
        method: 'POST',
      }),
      invalidatesTags: (_r, _e, { ticketId }) => [{ type: 'Ticket', id: ticketId }],
    }),

    getTicketEvents: builder.query<
      ApiResponse<
        Array<{
          id: string;
          type: string;
          actor: Record<string, unknown>;
          payload: Record<string, unknown>;
          created_at: string;
        }>
      >,
      string
    >({
      query: (ticketId) => `/tickets/${ticketId}/events`,
      providesTags: (_r, _e, ticketId) => [{ type: 'Ticket', id: `${ticketId}-events` }],
    }),
  }),
});

export const {
  useListTicketsQuery,
  useGetTicketQuery,
  useCreateTicketMutation,
  useUpdateTicketMutation,
  useChangeStatusMutation,
  useAssignTicketMutation,
  useDeleteTicketMutation,
  useBulkActionMutation,
  useGetCommentsQuery,
  useAddCommentMutation,
  useGetPresignedUrlMutation,
  useConfirmAttachmentMutation,
  useGetTicketEventsQuery,
} = ticketsApi;

/** @deprecated Use useListTicketsQuery */
export const useGetTicketsQuery = useListTicketsQuery;
