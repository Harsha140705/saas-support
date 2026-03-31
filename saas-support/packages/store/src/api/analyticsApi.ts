import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import type { RootState } from '../store';
import type { ApiResponse } from '@support/types';

// ─── Analytics data shapes ─────────────────────────────────────────────────

export interface TicketVolumeDataPoint {
  date: string;
  created: number;
  resolved: number;
  closed: number;
  reopened: number;
}

export interface OpenVsResolvedDataPoint {
  date: string;
  open: number;
  resolved: number;
}

export interface ResponseTimeDataPoint {
  date: string;
  avgFirstResponseHours: number;
  medianFirstResponseHours: number;
  slaTargetHours: number;
}

export interface MtrDataPoint {
  date: string;
  avgMtr: number; // Mean Time to Resolve in hours
  slaTargetHours: number;
}

export interface SlaComplianceData {
  totalTickets: number;
  compliantTickets: number;
  complianceRate: number;
  firstResponseCompliance: number;
  resolutionCompliance: number;
  byPriority: Array<{
    priority: string;
    complianceRate: number;
    totalTickets: number;
  }>;
}

export interface CsatDataPoint {
  date: string;
  avgScore: number;
  responseCount: number;
}

export interface CategoryDataPoint {
  category: string;
  count: number;
  percent: number;
}

export interface PeakHoursDataPoint {
  hour: number;
  dayOfWeek: number;
  count: number;
  intensity: number; // 0-1 normalized
}

export interface AgentPerformanceRow {
  agentId: string;
  agentName: string;
  agentAvatar?: string;
  openTickets: number;
  resolvedTickets: number;
  avgFirstResponseHours: number;
  avgResolutionHours: number;
  slaComplianceRate: number;
  avgCsatScore: number;
  breachedTickets: number;
}

export interface AnalyticsSummary {
  period: { from: string; to: string };
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  avgFirstResponseHours: number;
  avgResolutionHours: number;
  slaComplianceRate: number;
  avgCsatScore: number;
  csatResponseCount: number;
  reopenRate: number;
  topCategory: string;
  changePercents: {
    totalTickets: number;
    avgFirstResponseHours: number;
    avgResolutionHours: number;
    slaComplianceRate: number;
    avgCsatScore: number;
  };
}

export interface DateRangeParams {
  from: string;
  to: string;
  tenantId: string;
  granularity?: 'day' | 'week' | 'month';
  teamId?: string;
  agentId?: string;
}

export interface ExportJobResponse {
  jobId: string;
  status: 'pending' | 'processing' | 'done' | 'failed';
  downloadUrl?: string;
  estimatedCompleteAt?: string;
}

export const analyticsApi = createApi({
  reducerPath: 'analyticsApi',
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
  tagTypes: ['Analytics'],
  endpoints: (builder) => ({
    // ─── Summary KPIs ─────────────────────────────────────────────
    getAnalyticsSummary: builder.query<ApiResponse<AnalyticsSummary>, DateRangeParams>({
      query: ({ tenantId, from, to, teamId, agentId }) => ({
        url: '/analytics/summary',
        params: { tenant_id: tenantId, from, to, team_id: teamId, agent_id: agentId },
      }),
      providesTags: ['Analytics'],
    }),

    // ─── Ticket volume over time ──────────────────────────────────
    getTicketVolume: builder.query<ApiResponse<TicketVolumeDataPoint[]>, DateRangeParams>({
      query: ({ tenantId, from, to, granularity = 'day', teamId }) => ({
        url: '/analytics/ticket-volume',
        params: { tenant_id: tenantId, from, to, granularity, team_id: teamId },
      }),
      providesTags: ['Analytics'],
    }),

    // ─── Open vs resolved ─────────────────────────────────────────
    getOpenVsResolved: builder.query<ApiResponse<OpenVsResolvedDataPoint[]>, DateRangeParams>({
      query: ({ tenantId, from, to, granularity = 'day' }) => ({
        url: '/analytics/open-vs-resolved',
        params: { tenant_id: tenantId, from, to, granularity },
      }),
      providesTags: ['Analytics'],
    }),

    // ─── Response time trend ──────────────────────────────────────
    getResponseTime: builder.query<ApiResponse<ResponseTimeDataPoint[]>, DateRangeParams>({
      query: ({ tenantId, from, to, granularity = 'day', teamId, agentId }) => ({
        url: '/analytics/response-time',
        params: { tenant_id: tenantId, from, to, granularity, team_id: teamId, agent_id: agentId },
      }),
      providesTags: ['Analytics'],
    }),

    // ─── Mean time to resolve ─────────────────────────────────────
    getMtr: builder.query<ApiResponse<MtrDataPoint[]>, DateRangeParams>({
      query: ({ tenantId, from, to, granularity = 'week', teamId, agentId }) => ({
        url: '/analytics/mtr',
        params: { tenant_id: tenantId, from, to, granularity, team_id: teamId, agent_id: agentId },
      }),
      providesTags: ['Analytics'],
    }),

    // ─── SLA compliance ───────────────────────────────────────────
    getSlaCompliance: builder.query<ApiResponse<SlaComplianceData>, DateRangeParams>({
      query: ({ tenantId, from, to, teamId }) => ({
        url: '/analytics/sla-compliance',
        params: { tenant_id: tenantId, from, to, team_id: teamId },
      }),
      providesTags: ['Analytics'],
    }),

    // ─── CSAT trend ───────────────────────────────────────────────
    getCsatTrend: builder.query<ApiResponse<CsatDataPoint[]>, DateRangeParams>({
      query: ({ tenantId, from, to, granularity = 'week', agentId }) => ({
        url: '/analytics/csat',
        params: { tenant_id: tenantId, from, to, granularity, agent_id: agentId },
      }),
      providesTags: ['Analytics'],
    }),

    // ─── Category breakdown ───────────────────────────────────────
    getCategoryBreakdown: builder.query<ApiResponse<CategoryDataPoint[]>, DateRangeParams>({
      query: ({ tenantId, from, to }) => ({
        url: '/analytics/categories',
        params: { tenant_id: tenantId, from, to },
      }),
      providesTags: ['Analytics'],
    }),

    // ─── Peak hours heatmap ───────────────────────────────────────
    getPeakHours: builder.query<ApiResponse<PeakHoursDataPoint[]>, DateRangeParams>({
      query: ({ tenantId, from, to }) => ({
        url: '/analytics/peak-hours',
        params: { tenant_id: tenantId, from, to },
      }),
      providesTags: ['Analytics'],
    }),

    // ─── Agent performance table ──────────────────────────────────
    getAgentPerformance: builder.query<
      ApiResponse<AgentPerformanceRow[]>,
      DateRangeParams & { sortBy?: string; sortOrder?: 'asc' | 'desc' }
    >({
      query: ({ tenantId, from, to, teamId, sortBy = 'resolvedTickets', sortOrder = 'desc' }) => ({
        url: '/analytics/agent-performance',
        params: { tenant_id: tenantId, from, to, team_id: teamId, sort_by: sortBy, sort_order: sortOrder },
      }),
      providesTags: ['Analytics'],
    }),

    // ─── Start CSV/PDF export job ─────────────────────────────────
    startExportJob: builder.mutation<
      ApiResponse<ExportJobResponse>,
      DateRangeParams & { format: 'csv' | 'pdf'; reportType: string }
    >({
      query: ({ tenantId, from, to, format, reportType, teamId, agentId }) => ({
        url: '/analytics/export',
        method: 'POST',
        body: {
          tenant_id: tenantId,
          from,
          to,
          format,
          report_type: reportType,
          team_id: teamId,
          agent_id: agentId,
        },
      }),
    }),

    // ─── Poll export job status ───────────────────────────────────
    getExportJobStatus: builder.query<
      ApiResponse<ExportJobResponse>,
      { jobId: string; tenantId: string }
    >({
      query: ({ jobId, tenantId }) => ({
        url: `/analytics/export/${jobId}`,
        params: { tenant_id: tenantId },
      }),
    }),
  }),
});

export const {
  useGetAnalyticsSummaryQuery,
  useGetTicketVolumeQuery,
  useGetOpenVsResolvedQuery,
  useGetResponseTimeQuery,
  useGetMtrQuery,
  useGetSlaComplianceQuery,
  useGetCsatTrendQuery,
  useGetCategoryBreakdownQuery,
  useGetPeakHoursQuery,
  useGetAgentPerformanceQuery,
  useStartExportJobMutation,
  useGetExportJobStatusQuery,
  useLazyGetExportJobStatusQuery,
} = analyticsApi;
