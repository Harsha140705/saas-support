import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import type { RootState } from '../store';
import type {
  ApiResponse,
  PaginatedResponse,
  User,
  UserRole,
  Team,
  TeamCreateInput,
  TeamUpdateInput,
  SlaPolicy,
  SlaCreateInput,
  Tenant,
  TenantSettings,
  PaginationParams,
} from '@support/types';

// ─── Admin-specific types ──────────────────────────────────────────────────

export interface InviteUserInput {
  email: string;
  role: UserRole;
  teamIds?: string[];
}

export interface UpdateUserInput {
  name?: string;
  role?: UserRole;
  teamIds?: string[];
  isActive?: boolean;
}

export interface WebhookEndpoint {
  id: string;
  tenantId: string;
  url: string;
  events: string[];
  secret: string;
  isActive: boolean;
  lastDeliveredAt?: string;
  failureCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookCreateInput {
  url: string;
  events: string[];
}

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  event: string;
  payload: Record<string, unknown>;
  responseStatus?: number;
  responseBody?: string;
  attempt: number;
  deliveredAt: string;
  success: boolean;
  durationMs: number;
}

export const adminApi = createApi({
  reducerPath: 'adminApi',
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
  tagTypes: ['User', 'Team', 'SlaPolicy', 'TenantSettings', 'Webhook', 'WebhookDelivery'],
  endpoints: (builder) => ({
    // ─── Users ────────────────────────────────────────────────────
    getUsers: builder.query<
      PaginatedResponse<User>,
      PaginationParams & { tenantId: string; role?: UserRole; search?: string; isActive?: boolean }
    >({
      query: ({ tenantId, page = 1, pageSize = 25, role, search, isActive }) => ({
        url: '/admin/users',
        params: { tenant_id: tenantId, page, page_size: pageSize, role, search, is_active: isActive },
      }),
      providesTags: (result) =>
        result
          ? [...result.data.map(({ id }) => ({ type: 'User' as const, id })), { type: 'User', id: 'LIST' }]
          : [{ type: 'User', id: 'LIST' }],
    }),

    inviteUser: builder.mutation<
      ApiResponse<{ invited: boolean; user: User }>,
      InviteUserInput & { tenantId: string }
    >({
      query: ({ tenantId, ...body }) => ({
        url: '/admin/users/invite',
        method: 'POST',
        body: { ...body, tenant_id: tenantId },
      }),
      invalidatesTags: [{ type: 'User', id: 'LIST' }],
    }),

    updateUser: builder.mutation<
      ApiResponse<User>,
      { userId: string; data: UpdateUserInput; tenantId: string }
    >({
      query: ({ userId, data, tenantId }) => ({
        url: `/admin/users/${userId}`,
        method: 'PATCH',
        body: data,
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { userId }) => [
        { type: 'User', id: userId },
        { type: 'User', id: 'LIST' },
      ],
    }),

    deactivateUser: builder.mutation<ApiResponse<User>, { userId: string; tenantId: string }>({
      query: ({ userId, tenantId }) => ({
        url: `/admin/users/${userId}/deactivate`,
        method: 'POST',
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { userId }) => [{ type: 'User', id: userId }, { type: 'User', id: 'LIST' }],
    }),

    // ─── Teams ────────────────────────────────────────────────────
    getTeams: builder.query<ApiResponse<Team[]>, { tenantId: string }>({
      query: ({ tenantId }) => ({
        url: '/admin/teams',
        params: { tenant_id: tenantId },
      }),
      providesTags: (result) =>
        result
          ? [...result.data.map(({ id }) => ({ type: 'Team' as const, id })), { type: 'Team', id: 'LIST' }]
          : [{ type: 'Team', id: 'LIST' }],
    }),

    createTeam: builder.mutation<ApiResponse<Team>, TeamCreateInput & { tenantId: string }>({
      query: ({ tenantId, ...body }) => ({
        url: '/admin/teams',
        method: 'POST',
        body: { ...body, tenant_id: tenantId },
      }),
      invalidatesTags: [{ type: 'Team', id: 'LIST' }],
    }),

    updateTeam: builder.mutation<
      ApiResponse<Team>,
      { teamId: string; data: TeamUpdateInput; tenantId: string }
    >({
      query: ({ teamId, data, tenantId }) => ({
        url: `/admin/teams/${teamId}`,
        method: 'PATCH',
        body: data,
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { teamId }) => [{ type: 'Team', id: teamId }, { type: 'Team', id: 'LIST' }],
    }),

    deleteTeam: builder.mutation<ApiResponse<null>, { teamId: string; tenantId: string }>({
      query: ({ teamId, tenantId }) => ({
        url: `/admin/teams/${teamId}`,
        method: 'DELETE',
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { teamId }) => [{ type: 'Team', id: teamId }, { type: 'Team', id: 'LIST' }],
    }),

    addTeamMember: builder.mutation<
      ApiResponse<Team>,
      { teamId: string; userId: string; tenantId: string }
    >({
      query: ({ teamId, userId, tenantId }) => ({
        url: `/admin/teams/${teamId}/members`,
        method: 'POST',
        body: { user_id: userId, tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { teamId }) => [{ type: 'Team', id: teamId }],
    }),

    removeTeamMember: builder.mutation<
      ApiResponse<Team>,
      { teamId: string; userId: string; tenantId: string }
    >({
      query: ({ teamId, userId, tenantId }) => ({
        url: `/admin/teams/${teamId}/members/${userId}`,
        method: 'DELETE',
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { teamId }) => [{ type: 'Team', id: teamId }],
    }),

    // ─── SLA Policies ─────────────────────────────────────────────
    getSlaPolicies: builder.query<ApiResponse<SlaPolicy[]>, { tenantId: string }>({
      query: ({ tenantId }) => ({
        url: '/admin/sla-policies',
        params: { tenant_id: tenantId },
      }),
      providesTags: (result) =>
        result
          ? [...result.data.map(({ id }) => ({ type: 'SlaPolicy' as const, id })), { type: 'SlaPolicy', id: 'LIST' }]
          : [{ type: 'SlaPolicy', id: 'LIST' }],
    }),

    createSlaPolicy: builder.mutation<ApiResponse<SlaPolicy>, SlaCreateInput & { tenantId: string }>({
      query: ({ tenantId, ...body }) => ({
        url: '/admin/sla-policies',
        method: 'POST',
        body: { ...body, tenant_id: tenantId },
      }),
      invalidatesTags: [{ type: 'SlaPolicy', id: 'LIST' }],
    }),

    updateSlaPolicy: builder.mutation<
      ApiResponse<SlaPolicy>,
      { policyId: string; data: Partial<SlaCreateInput>; tenantId: string }
    >({
      query: ({ policyId, data, tenantId }) => ({
        url: `/admin/sla-policies/${policyId}`,
        method: 'PATCH',
        body: data,
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { policyId }) => [{ type: 'SlaPolicy', id: policyId }, { type: 'SlaPolicy', id: 'LIST' }],
    }),

    deleteSlaPolicy: builder.mutation<ApiResponse<null>, { policyId: string; tenantId: string }>({
      query: ({ policyId, tenantId }) => ({
        url: `/admin/sla-policies/${policyId}`,
        method: 'DELETE',
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { policyId }) => [{ type: 'SlaPolicy', id: policyId }, { type: 'SlaPolicy', id: 'LIST' }],
    }),

    // ─── Tenant Settings ──────────────────────────────────────────
    getTenantSettings: builder.query<ApiResponse<Tenant>, { tenantId: string }>({
      query: ({ tenantId }) => ({
        url: `/admin/settings`,
        params: { tenant_id: tenantId },
      }),
      providesTags: [{ type: 'TenantSettings', id: 'SETTINGS' }],
    }),

    updateTenantSettings: builder.mutation<
      ApiResponse<Tenant>,
      { data: Partial<TenantSettings>; tenantId: string }
    >({
      query: ({ data, tenantId }) => ({
        url: '/admin/settings',
        method: 'PATCH',
        body: { ...data, tenant_id: tenantId },
      }),
      invalidatesTags: [{ type: 'TenantSettings', id: 'SETTINGS' }],
    }),

    // ─── Webhooks ─────────────────────────────────────────────────
    getWebhooks: builder.query<ApiResponse<WebhookEndpoint[]>, { tenantId: string }>({
      query: ({ tenantId }) => ({
        url: '/admin/webhooks',
        params: { tenant_id: tenantId },
      }),
      providesTags: [{ type: 'Webhook', id: 'LIST' }],
    }),

    createWebhook: builder.mutation<ApiResponse<WebhookEndpoint>, WebhookCreateInput & { tenantId: string }>({
      query: ({ tenantId, ...body }) => ({
        url: '/admin/webhooks',
        method: 'POST',
        body: { ...body, tenant_id: tenantId },
      }),
      invalidatesTags: [{ type: 'Webhook', id: 'LIST' }],
    }),

    updateWebhook: builder.mutation<
      ApiResponse<WebhookEndpoint>,
      { webhookId: string; data: Partial<WebhookCreateInput>; tenantId: string }
    >({
      query: ({ webhookId, data, tenantId }) => ({
        url: `/admin/webhooks/${webhookId}`,
        method: 'PATCH',
        body: data,
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { webhookId }) => [{ type: 'Webhook', id: webhookId }, { type: 'Webhook', id: 'LIST' }],
    }),

    deleteWebhook: builder.mutation<ApiResponse<null>, { webhookId: string; tenantId: string }>({
      query: ({ webhookId, tenantId }) => ({
        url: `/admin/webhooks/${webhookId}`,
        method: 'DELETE',
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { webhookId }) => [{ type: 'Webhook', id: webhookId }, { type: 'Webhook', id: 'LIST' }],
    }),

    getWebhookDeliveries: builder.query<
      ApiResponse<WebhookDelivery[]>,
      { webhookId: string; tenantId: string; limit?: number }
    >({
      query: ({ webhookId, tenantId, limit = 50 }) => ({
        url: `/admin/webhooks/${webhookId}/deliveries`,
        params: { tenant_id: tenantId, limit },
      }),
      providesTags: (_result, _error, { webhookId }) => [{ type: 'WebhookDelivery', id: webhookId }],
    }),

    retryWebhookDelivery: builder.mutation<
      ApiResponse<WebhookDelivery>,
      { webhookId: string; deliveryId: string; tenantId: string }
    >({
      query: ({ webhookId, deliveryId, tenantId }) => ({
        url: `/admin/webhooks/${webhookId}/deliveries/${deliveryId}/retry`,
        method: 'POST',
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (_result, _error, { webhookId }) => [{ type: 'WebhookDelivery', id: webhookId }],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useInviteUserMutation,
  useUpdateUserMutation,
  useDeactivateUserMutation,
  useGetTeamsQuery,
  useCreateTeamMutation,
  useUpdateTeamMutation,
  useDeleteTeamMutation,
  useAddTeamMemberMutation,
  useRemoveTeamMemberMutation,
  useGetSlaPoliciesQuery,
  useCreateSlaPolicyMutation,
  useUpdateSlaPolicyMutation,
  useDeleteSlaPolicyMutation,
  useGetTenantSettingsQuery,
  useUpdateTenantSettingsMutation,
  useGetWebhooksQuery,
  useCreateWebhookMutation,
  useUpdateWebhookMutation,
  useDeleteWebhookMutation,
  useGetWebhookDeliveriesQuery,
  useRetryWebhookDeliveryMutation,
} = adminApi;
