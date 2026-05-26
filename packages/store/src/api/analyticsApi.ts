import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../store';

export interface VolumeSeries {
  date: string;
  created: number;
  resolved: number;
  closed: number;
  reopened: number;
}
export interface ResponseSeries {
  date: string;
  avg_first_response_hours: number;
  median_first_response_hours: number;
  sla_target_hours: number;
}
export interface MtrSeries {
  date: string;
  avg_mtr: number;
  sla_target_hours: number;
}
export interface SlaCompliance {
  total_tickets: number;
  compliant_tickets: number;
  compliance_rate: number;
  first_response_compliance: number;
  resolution_compliance: number;
  by_priority: unknown[];
}
export interface CsatSeries {
  date: string;
  avg_score: number;
  response_count: number;
}
export interface CategoryItem {
  category: string;
  count: number;
  percent: number;
}
export interface PeakHour {
  hour: number;
  day_of_week: number;
  count: number;
  intensity: number;
}
export interface AgentPerf {
  agent_id: string;
  agent_name: string;
  agent_avatar?: string;
  open_tickets: number;
  resolved_tickets: number;
  avg_first_response_hours: number;
  avg_resolution_hours: number;
  sla_compliance_rate: number;
  avg_csat_score: number;
  breached_tickets: number;
}
export interface Summary {
  total_tickets: number;
  open_tickets: number;
  resolved_tickets: number;
  avg_first_response_hours: number;
  avg_resolution_hours: number;
  sla_compliance_rate: number;
  avg_csat_score: number;
  csat_response_count: number;
  reopen_rate: number;
  change_percents: Record<string, number>;
}

type Granularity = 'day' | 'week' | 'month';
interface DateParams {
  from: string;
  to: string;
  granularity?: Granularity;
  team_id?: string;
  agent_id?: string;
}

const apiBase =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000';

export const analyticsApi = createApi({
  reducerPath: 'analyticsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${apiBase}/api/v1`,
    prepareHeaders: (headers, { getState }) => {
      const s = getState() as RootState;
      if (s.auth.accessToken) headers.set('Authorization', `Bearer ${s.auth.accessToken}`);
      if (s.auth.tenantId) headers.set('X-Tenant-ID', s.auth.tenantId);
      return headers;
    },
  }),
  tagTypes: ['Analytics'],
  endpoints: (b) => ({
    getSummary: b.query<{ data: Summary }, { from: string; to: string; team_id?: string }>({
      query: (p) => ({ url: '/analytics/summary', params: p }),
      providesTags: ['Analytics'],
    }),
    getVolume: b.query<{ data: VolumeSeries[] }, DateParams>({
      query: (p) => ({ url: '/analytics/ticket-volume', params: p }),
      providesTags: ['Analytics'],
    }),
    getResponseTime: b.query<{ data: ResponseSeries[] }, DateParams>({
      query: (p) => ({ url: '/analytics/response-time', params: p }),
      providesTags: ['Analytics'],
    }),
    getMtr: b.query<{ data: MtrSeries[] }, DateParams>({
      query: (p) => ({ url: '/analytics/mean-time-to-resolve', params: p }),
      providesTags: ['Analytics'],
    }),
    getSlaCompliance: b.query<{ data: SlaCompliance }, { from: string; to: string; team_id?: string }>({
      query: (p) => ({ url: '/analytics/sla-compliance', params: p }),
      providesTags: ['Analytics'],
    }),
    getCsat: b.query<{ data: CsatSeries[] }, DateParams>({
      query: (p) => ({ url: '/analytics/csat', params: p }),
      providesTags: ['Analytics'],
    }),
    getCategories: b.query<{ data: CategoryItem[] }, { from: string; to: string }>({
      query: (p) => ({ url: '/analytics/categories', params: p }),
      providesTags: ['Analytics'],
    }),
    getPeakHours: b.query<{ data: PeakHour[] }, { from: string; to: string }>({
      query: (p) => ({ url: '/analytics/peak-hours', params: p }),
      providesTags: ['Analytics'],
    }),
    getAgentPerf: b.query<
      { data: AgentPerf[] },
      { from: string; to: string; team_id?: string; sort_by?: string; sort_order?: string }
    >({
      query: (p) => ({ url: '/analytics/agent-performance', params: p }),
      providesTags: ['Analytics'],
    }),
  }),
});

export const {
  useGetSummaryQuery,
  useGetVolumeQuery,
  useGetResponseTimeQuery,
  useGetMtrQuery,
  useGetSlaComplianceQuery,
  useGetCsatQuery,
  useGetCategoriesQuery,
  useGetPeakHoursQuery,
  useGetAgentPerfQuery,
} = analyticsApi;
