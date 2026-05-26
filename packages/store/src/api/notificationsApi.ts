import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../store';

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  ticket_id?: string;
  ticket_number?: string;
  created_at: string;
  metadata?: Record<string, unknown>;
}

export interface NotifListResponse {
  data: Notification[];
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
    has_next_page: boolean;
    has_prev_page: boolean;
  };
}

const apiBase =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000';

export const notificationsApi = createApi({
  reducerPath: 'notificationsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${apiBase}/api/v1`,
    prepareHeaders: (headers, { getState }) => {
      const s = getState() as RootState;
      if (s.auth.accessToken) headers.set('Authorization', `Bearer ${s.auth.accessToken}`);
      if (s.auth.tenantId) headers.set('X-Tenant-ID', s.auth.tenantId);
      return headers;
    },
  }),
  tagTypes: ['Notification'],
  endpoints: (b) => ({
    listNotifications: b.query<NotifListResponse, { page?: number; is_read?: boolean; type?: string }>({
      query: (params) => ({ url: '/notifications', params }),
      providesTags: (r) =>
        r
          ? [...r.data.map(({ id }) => ({ type: 'Notification' as const, id })), { type: 'Notification', id: 'LIST' }]
          : [{ type: 'Notification', id: 'LIST' }],
    }),
    markRead: b.mutation<void, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [{ type: 'Notification', id }, { type: 'Notification', id: 'LIST' }],
    }),
    markAllRead: b.mutation<void, void>({
      query: () => ({ url: '/notifications/read-all', method: 'POST' }),
      invalidatesTags: [{ type: 'Notification', id: 'LIST' }],
    }),
    deleteNotification: b.mutation<void, string>({
      query: (id) => ({ url: `/notifications/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Notification', id: 'LIST' }],
    }),
  }),
});

export const {
  useListNotificationsQuery,
  useMarkReadMutation,
  useMarkAllReadMutation,
  useDeleteNotificationMutation,
} = notificationsApi;
