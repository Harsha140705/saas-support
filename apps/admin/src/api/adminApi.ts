import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '@support/store';

// ── Types ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string; name: string; email: string; role: string; status: string;
  avatar_url?: string; tenant_id: string; created_at: string; last_login_at?: string;
  mfa_enabled: boolean;
}
export interface Team {
  id: string; name: string; description?: string; member_ids: string[];
  lead_id?: string; created_at: string;
}
export interface SlaPolicy {
  id: string; name: string; priority: string; description?: string;
  first_response_hours: number; resolution_hours: number; is_default: boolean;
  business_hours_only: boolean; created_at: string;
}
export interface WebhookEndpoint {
  id: string; url: string; description?: string; events: string[];
  is_active: boolean; secret?: string; created_at: string; last_triggered_at?: string;
}
export interface AuditEvent {
  id: string; actor_id: string; actor_name: string; actor_email: string;
  action: string; resource_type: string; resource_id?: string;
  resource_summary?: string; ip_address?: string; user_agent?: string;
  changes?: Record<string, unknown>; risk_level: string; created_at: string;
}
export interface TenantSettings {
  id: string; name: string; slug: string; plan: string; status: string;
  logo_url?: string; primary_color?: string; support_email?: string;
  custom_domain?: string;
  // Flattened from nested settings dict
  timezone: string; max_agents: number;
  // Billing / trial
  trial_ends_at?: string; stripe_customer_id?: string;
  // Full nested settings dict (for advanced consumers)
  settings?: Record<string, unknown>;
  created_at: string; updated_at: string;
}
export interface SubscriptionInfo {
  plan: string;
  status: string;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  stripe_subscription_status?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end: boolean;
  trial_ends_at?: string | null;
  stripe_configured: boolean;
}
export interface Block {
  id: string; name: string;
  description?: string | null;
  contact_email?: string | null;
  manager_name?: string | null;
  unit_count?: number | null;
  floor_count?: number | null;
  is_active: boolean;
  tags: string[];
  custom_fields: Record<string, unknown>;
  created_at: string; updated_at: string;
}

// ── API ───────────────────────────────────────────────────────────────────────
export const adminApi = createApi({
  reducerPath: 'adminApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${import.meta.env.VITE_API_URL ?? ''}/api/v1/admin`,
    prepareHeaders: (headers, { getState }) => {
      const s = getState() as RootState;
      if (s.auth.accessToken) headers.set('Authorization', `Bearer ${s.auth.accessToken}`);
      if (s.auth.tenantId)    headers.set('X-Tenant-ID', s.auth.tenantId);
      return headers;
    },
  }),
  tagTypes: ['User', 'Team', 'SLA', 'Webhook', 'Audit', 'Tenant', 'Billing', 'Blocks'],
  endpoints: (b) => ({
    // Users
    listUsers:   b.query<{ data: User[] }, { page?: number; role?: string; status?: string; search?: string }>({
      query: (p) => ({ url: '/users', params: p }), providesTags: [{ type: 'User', id: 'LIST' }] }),
    inviteUser:  b.mutation<{ data: User }, { email: string; name: string; role: string }>({
      query: (body) => ({ url: '/users/invite', method: 'POST', body }), invalidatesTags: [{ type: 'User', id: 'LIST' }] }),
    updateUser:  b.mutation<{ data: User }, { id: string; role?: string; status?: string }>({
      query: ({ id, ...body }) => ({ url: `/users/${id}`, method: 'PATCH', body }), invalidatesTags: [{ type: 'User', id: 'LIST' }] }),
    deleteUser:  b.mutation<void, string>({
      query: (id) => ({ url: `/users/${id}`, method: 'DELETE' }), invalidatesTags: [{ type: 'User', id: 'LIST' }] }),

    // Teams
    listTeams:   b.query<{ data: Team[] }, void>({ query: () => '/teams', providesTags: [{ type: 'Team', id: 'LIST' }] }),
    createTeam:  b.mutation<{ data: Team }, { name: string; description?: string; lead_id?: string; member_ids?: string[] }>({
      query: (body) => ({ url: '/teams', method: 'POST', body }), invalidatesTags: [{ type: 'Team', id: 'LIST' }] }),
    updateTeam:  b.mutation<{ data: Team }, { id: string; name?: string; description?: string; lead_id?: string; member_ids?: string[] }>({
      query: ({ id, ...body }) => ({ url: `/teams/${id}`, method: 'PATCH', body }), invalidatesTags: [{ type: 'Team', id: 'LIST' }] }),
    deleteTeam:  b.mutation<void, string>({
      query: (id) => ({ url: `/teams/${id}`, method: 'DELETE' }), invalidatesTags: [{ type: 'Team', id: 'LIST' }] }),

    // SLA Policies
    listSla:     b.query<{ data: SlaPolicy[] }, void>({ query: () => '/sla-policies', providesTags: [{ type: 'SLA', id: 'LIST' }] }),
    createSla:   b.mutation<{ data: SlaPolicy }, Omit<SlaPolicy, 'id' | 'created_at'>>({
      query: (body) => ({ url: '/sla-policies', method: 'POST', body }), invalidatesTags: [{ type: 'SLA', id: 'LIST' }] }),
    updateSla:   b.mutation<{ data: SlaPolicy }, { id: string } & Partial<SlaPolicy>>({
      query: ({ id, ...body }) => ({ url: `/sla-policies/${id}`, method: 'PATCH', body }), invalidatesTags: [{ type: 'SLA', id: 'LIST' }] }),
    deleteSla:   b.mutation<void, string>({
      query: (id) => ({ url: `/sla-policies/${id}`, method: 'DELETE' }), invalidatesTags: [{ type: 'SLA', id: 'LIST' }] }),

    // Webhooks
    listWebhooks:   b.query<{ data: WebhookEndpoint[] }, void>({ query: () => '/webhooks', providesTags: [{ type: 'Webhook', id: 'LIST' }] }),
    createWebhook:  b.mutation<{ data: WebhookEndpoint }, { url: string; events: string[]; description?: string }>({
      query: (body) => ({ url: '/webhooks', method: 'POST', body }), invalidatesTags: [{ type: 'Webhook', id: 'LIST' }] }),
    toggleWebhook:  b.mutation<{ data: WebhookEndpoint }, { id: string; is_active: boolean }>({
      query: ({ id, ...body }) => ({ url: `/webhooks/${id}`, method: 'PATCH', body }), invalidatesTags: [{ type: 'Webhook', id: 'LIST' }] }),
    deleteWebhook:  b.mutation<void, string>({
      query: (id) => ({ url: `/webhooks/${id}`, method: 'DELETE' }), invalidatesTags: [{ type: 'Webhook', id: 'LIST' }] }),
    testWebhook:    b.mutation<{ success: boolean }, string>({
      query: (id) => ({ url: `/webhooks/${id}/test`, method: 'POST' }) }),

    // Audit Log
    listAudit:   b.query<{ data: AuditEvent[]; pagination: Record<string, number> }, { page?: number; resource_type?: string; risk_level?: string; from?: string; to?: string }>({
      query: (p) => ({ url: '/audit-log', params: p }), providesTags: [{ type: 'Audit', id: 'LIST' }] }),

    // Tenant Settings — URL corrected from /tenant to /settings
    getTenant:    b.query<{ data: TenantSettings }, void>({ query: () => '/settings', providesTags: ['Tenant'] }),
    updateTenant: b.mutation<{ data: TenantSettings }, Partial<TenantSettings>>({
      query: (body) => ({ url: '/settings', method: 'PATCH', body }), invalidatesTags: ['Tenant'] }),

    // Billing (under /admin/billing/*)
    getSubscription: b.query<{ data: SubscriptionInfo }, void>({
      query: () => '/billing/subscription', providesTags: ['Billing'] }),
    createCheckoutSession: b.mutation<{ data: { url: string } }, { plan: string }>({
      query: (body) => ({ url: '/billing/checkout', method: 'POST', body }),
      invalidatesTags: ['Billing', 'Tenant'],
    }),
    createPortalSession: b.mutation<{ data: { url: string } }, void>({
      query: () => ({ url: '/billing/portal', method: 'POST' }),
    }),

    // Blocks / Divisions (under /admin/blocks/*)
    listBlocks: b.query<{ data: Block[] }, void>({
      query: () => '/blocks', providesTags: [{ type: 'Blocks', id: 'LIST' }] }),
    createBlock: b.mutation<{ data: Block }, Partial<Block>>({
      query: (body) => ({ url: '/blocks', method: 'POST', body }),
      invalidatesTags: [{ type: 'Blocks', id: 'LIST' }] }),
    bulkCreateBlocks: b.mutation<{ data: { created: number; blocks: Block[] } }, { blocks: Partial<Block>[] }>({
      query: (body) => ({ url: '/blocks/bulk', method: 'POST', body }),
      invalidatesTags: [{ type: 'Blocks', id: 'LIST' }] }),
    updateBlock: b.mutation<{ data: Block }, { id: string } & Partial<Block>>({
      query: ({ id, ...body }) => ({ url: `/blocks/${id}`, method: 'PATCH', body }),
      invalidatesTags: [{ type: 'Blocks', id: 'LIST' }] }),
    deleteBlock: b.mutation<{ data: { deleted: number } }, string>({
      query: (id) => ({ url: `/blocks/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Blocks', id: 'LIST' }] }),
  }),
});

export const {
  useListUsersQuery, useInviteUserMutation, useUpdateUserMutation, useDeleteUserMutation,
  useListTeamsQuery, useCreateTeamMutation, useUpdateTeamMutation, useDeleteTeamMutation,
  useListSlaQuery, useCreateSlaMutation, useUpdateSlaMutation, useDeleteSlaMutation,
  useListWebhooksQuery, useCreateWebhookMutation, useToggleWebhookMutation, useDeleteWebhookMutation, useTestWebhookMutation,
  useListAuditQuery,
  useGetTenantQuery, useUpdateTenantMutation,
  useGetSubscriptionQuery, useCreateCheckoutSessionMutation, useCreatePortalSessionMutation,
  useListBlocksQuery, useCreateBlockMutation, useBulkCreateBlocksMutation, useUpdateBlockMutation, useDeleteBlockMutation,
} = adminApi;

// All available webhook events
export const WEBHOOK_EVENTS = [
  'ticket.created', 'ticket.updated', 'ticket.assigned', 'ticket.status_changed',
  'ticket.resolved', 'ticket.closed', 'ticket.reopened', 'ticket.deleted',
  'comment.created', 'comment.updated',
  'sla.first_response_breached', 'sla.resolution_breached',
  'csat.received', 'user.created', 'user.updated',
];
