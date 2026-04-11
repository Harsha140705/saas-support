import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import type { RootState } from '../store';
import type {
  ApiResponse,
  PaginatedResponse,
  Notification,
  NotificationSummary,
  NotificationUpdateInput,
  MarkAllReadInput,
  PaginationParams,
  NotificationPreferences,
} from '@support/types';

export const notificationsApi = createApi({
  reducerPath: 'notificationsApi',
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
  tagTypes: ['Notification', 'NotificationSummary', 'NotificationPrefs'],
  endpoints: (builder) => ({
    // ─── Get paginated notifications ──────────────────────────────
    getNotifications: builder.query<
      PaginatedResponse<Notification>,
      PaginationParams & { tenantId: string; unreadOnly?: boolean }
    >({
      query: ({ tenantId, page = 1, pageSize = 20, unreadOnly }) => ({
        url: '/notifications',
        params: {
          tenant_id: tenantId,
          page,
          page_size: pageSize,
          unread_only: unreadOnly,
        },
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: 'Notification' as const, id })),
              { type: 'Notification', id: 'LIST' },
            ]
          : [{ type: 'Notification', id: 'LIST' }],
    }),

    // ─── Get unread count summary ─────────────────────────────────
    getNotificationSummary: builder.query<ApiResponse<NotificationSummary>, { tenantId: string }>({
      query: ({ tenantId }) => ({
        url: '/notifications/summary',
        params: { tenant_id: tenantId },
      }),
      providesTags: [{ type: 'NotificationSummary', id: 'SUMMARY' }],
    }),

    // ─── Mark single notification as read ────────────────────────
    markNotificationRead: builder.mutation<
      ApiResponse<Notification>,
      { id: string; data: NotificationUpdateInput; tenantId: string }
    >({
      query: ({ id, data, tenantId }) => ({
        url: `/notifications/${id}`,
        method: 'PATCH',
        body: data,
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Notification', id },
        { type: 'NotificationSummary', id: 'SUMMARY' },
      ],
    }),

    // ─── Mark all notifications as read ──────────────────────────
    markAllRead: builder.mutation<ApiResponse<{ count: number }>, MarkAllReadInput>({
      query: (body) => ({
        url: '/notifications/mark-all-read',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Notification', id: 'LIST' },
        { type: 'NotificationSummary', id: 'SUMMARY' },
      ],
    }),

    // ─── Delete / clear read notifications ───────────────────────
    clearReadNotifications: builder.mutation<
      ApiResponse<{ count: number }>,
      { tenantId: string }
    >({
      query: ({ tenantId }) => ({
        url: '/notifications/clear-read',
        method: 'DELETE',
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: [{ type: 'Notification', id: 'LIST' }],
    }),

    // ─── Get notification preferences ─────────────────────────────
    getNotificationPreferences: builder.query<
      ApiResponse<NotificationPreferences>,
      { tenantId: string }
    >({
      query: ({ tenantId }) => ({
        url: '/notifications/preferences',
        params: { tenant_id: tenantId },
      }),
      providesTags: [{ type: 'NotificationPrefs', id: 'PREFS' }],
    }),

    // ─── Update notification preferences ──────────────────────────
    updateNotificationPreferences: builder.mutation<
      ApiResponse<NotificationPreferences>,
      { data: Partial<NotificationPreferences>; tenantId: string }
    >({
      query: ({ data, tenantId }) => ({
        url: '/notifications/preferences',
        method: 'PUT',
        body: { ...data, tenant_id: tenantId },
      }),
      invalidatesTags: [{ type: 'NotificationPrefs', id: 'PREFS' }],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useGetNotificationSummaryQuery,
  useMarkNotificationReadMutation,
  useMarkAllReadMutation,
  useClearReadNotificationsMutation,
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} = notificationsApi;
