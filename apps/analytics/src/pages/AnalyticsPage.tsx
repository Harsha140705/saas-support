import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, ComposedChart,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import {
  useGetSummaryQuery, useGetVolumeQuery, useGetResponseTimeQuery,
  useGetMtrQuery, useGetSlaComplianceQuery, useGetCsatQuery,
  useGetCategoriesQuery, useGetPeakHoursQuery, useGetAgentPerfQuery,
} from '../api/analyticsApi';
import { Card, ChartTooltip, StatPill, exportCsv, ExportBtn } from '../components/shared';
import { PeakHoursHeatmap } from '../components/PeakHoursHeatmap';
import { AgentComparison } from '../components/AgentComparison';

// ── Constants ─────────────────────────────────────────────────────────────────
const C = { primary: '#6366f1', violet: '#8b5cf6', green: '#22c55e', amber: '#f59e0b', blue: '#3b82f6', red: '#ef4444', cyan: '#06b6d4' };
const PIE_COLORS = [C.primary, C.violet, C.blue, C.green, C.amber, C.red, C.cyan];

type Tab   = 'overview' | 'sla' | 'agents' | 'heatmap';
type Range = '7d' | '30d' | '90d';
type Granularity = 'day' | 'week' | 'month';

function rangeToParams(r: Range): { from: string; to: string; granularity: Granularity } {
  const to  = new Date();
  const from = new Date();
  const map: Record<Range, [number, Granularity]> = { '7d': [7, 'day'], '30d': [30, 'day'], '90d': [90, 'week'] };
  const [days, gran] = map[r];
  from.setDate(from.getDate() - days);
  return { from: from.toISOString(), to: to.toISOString(), granularity: gran };
}

function fmtH(h: number)  { return h < 1 ? `${Math.round(h * 60)}m` : `${h.toFixed(1)}h`; }
function fmtPct(r: number) { return `${Math.round(r * 100)}%`; }

// ── SLA Drill-down ────────────────────────────────────────────────────────────
function SlaSection({ from, to, granularity }: { from: string; to: string; granularity: Granularity; loading?: boolean }) {
  const { data: slaRes, isLoading: sl } = useGetSlaComplianceQuery({ from, to });
  const { data: volRes, isLoading: vl } = useGetVolumeQuery({ from, to, granularity });

  const sla     = slaRes?.data;
  const volume  = volRes?.data ?? [];
  const loading = sl || vl;

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatPill label="Total Tickets"    value={loading ? '—' : String(sla?.total_tickets ?? 0)} />
        <StatPill label="Compliant"        value={loading ? '—' : String(sla?.compliant_tickets ?? 0)} color="text-green-400" />
        <StatPill label="First Response"   value={loading ? '—' : fmtPct(sla?.first_response_compliance ?? 0)}
          color={(sla?.first_response_compliance ?? 0) >= 0.9 ? 'text-green-400' : 'text-amber-400'} />
        <StatPill label="Resolution SLA"   value={loading ? '—' : fmtPct(sla?.resolution_compliance ?? 0)}
          color={(sla?.resolution_compliance ?? 0) >= 0.9 ? 'text-green-400' : 'text-red-400'} />
      </div>

      {/* Volume with SLA overlay */}
      <Card title="Ticket Volume & SLA" subtitle="Created vs Resolved with SLA compliance reference"
        actions={<ExportBtn onClick={() => exportCsv('volume.csv', volume as unknown as Record<string, unknown>[])} />}>
        {loading ? (
          <div className="flex items-center justify-center h-52"><div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" /></div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <ComposedChart data={volume as any[]} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
              <YAxis yAxisId="left"  tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Bar yAxisId="left" dataKey="created"  fill={C.primary} name="created"  opacity={0.8} radius={[3,3,0,0]} />
              <Bar yAxisId="left" dataKey="resolved" fill={C.green}   name="resolved" opacity={0.8} radius={[3,3,0,0]} />
              {sla && (
                <ReferenceLine yAxisId="left" y={sla.compliant_tickets}
                  stroke={C.amber} strokeDasharray="5 5" label={{ value: 'SLA target', position: 'right', fontSize: 9, fill: C.amber }} />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </Card>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [tab,   setTab]   = useState<Tab>('overview');
  const [range, setRange] = useState<Range>('30d');
  const params = useMemo(() => rangeToParams(range), [range]);

  const { data: sumRes,  isLoading: ls } = useGetSummaryQuery({ from: params.from, to: params.to });
  const { data: volRes,  isLoading: lv } = useGetVolumeQuery(params);
  const { data: rtRes,   isLoading: lr } = useGetResponseTimeQuery(params);
  const { data: mtrRes,  isLoading: lm } = useGetMtrQuery(params);
  const { data: csatRes, isLoading: lc } = useGetCsatQuery(params);
  const { data: catRes,  isLoading: lcat } = useGetCategoriesQuery({ from: params.from, to: params.to });
  const { data: phRes,   isLoading: lph } = useGetPeakHoursQuery({ from: params.from, to: params.to });
  const { data: agRes,   isLoading: lag } = useGetAgentPerfQuery({ from: params.from, to: params.to });

  const summary = sumRes?.data;
  const volume  = volRes?.data ?? [];
  const rt      = rtRes?.data ?? [];
  const mtr     = mtrRes?.data ?? [];
  const csat    = csatRes?.data ?? [];
  const cats    = catRes?.data ?? [];
  const peaks   = phRes?.data ?? [];
  const agents  = agRes?.data ?? [];

  const TABS: { key: Tab; label: string; icon: string }[] = [
    { key: 'overview', label: 'Overview',  icon: '📊' },
    { key: 'sla',      label: 'SLA',       icon: '✅' },
    { key: 'agents',   label: 'Agents',    icon: '👥' },
    { key: 'heatmap',  label: 'Heat Map',  icon: '🌡️' },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60 bg-neutral-900/40 flex-shrink-0">
        <h1 className="text-lg font-bold text-neutral-100">Analytics</h1>

        <div className="flex items-center bg-neutral-800/60 rounded-xl p-1 gap-0.5">
          {(['7d', '30d', '90d'] as Range[]).map((r) => (
            <button key={r} onClick={() => setRange(r)}
              className={clsx('px-3 py-1 rounded-lg text-xs font-medium transition-all',
                range === r ? 'bg-primary-500/20 text-primary-300' : 'text-neutral-500 hover:text-neutral-300')}>
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────────── */}
      <div className="flex items-center px-6 border-b border-neutral-800/40 gap-1 flex-shrink-0 bg-neutral-900/20">
        {TABS.map(({ key, label, icon }) => (
          <button key={key} onClick={() => setTab(key)}
            className={clsx('flex items-center gap-1.5 px-4 py-3 text-xs font-medium transition-all', tab === key ? 'tab-active' : 'tab-inactive')}>
            <span>{icon}</span> {label}
          </button>
        ))}
      </div>

      {/* ── Content ────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5 max-w-[1400px] mx-auto w-full">

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <>
            {/* Summary pills */}
            <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
              {[
                { label: 'Total',     value: ls ? '—' : String(summary?.total_tickets ?? 0),            color: 'text-primary-300' },
                { label: 'Open',      value: ls ? '—' : String(summary?.open_tickets ?? 0),             color: 'text-blue-300' },
                { label: 'Resolved',  value: ls ? '—' : String(summary?.resolved_tickets ?? 0),         color: 'text-green-300' },
                { label: 'Avg FRT',   value: ls ? '—' : fmtH(summary?.avg_first_response_hours ?? 0),  color: 'text-amber-300' },
                { label: 'Avg MTR',   value: ls ? '—' : fmtH(summary?.avg_resolution_hours ?? 0),      color: 'text-violet-300' },
                { label: 'CSAT',      value: ls ? '—' : (summary?.avg_csat_score ?? 0).toFixed(1) + '★', color: 'text-yellow-300' },
              ].map(p => <StatPill key={p.label} {...p} />)}
            </div>

            {/* Volume area + MTR line */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              <Card title="Ticket Volume" subtitle="Created vs Resolved vs Closed"
                actions={<ExportBtn onClick={() => exportCsv('volume.csv', volume as unknown as Record<string, unknown>[])} />}>
                {lv ? <div className="flex items-center justify-center h-56"><div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" /></div> : (
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={volume as any[]} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.primary} stopOpacity={0.3}/><stop offset="95%" stopColor={C.primary} stopOpacity={0}/></linearGradient>
                        <linearGradient id="gR" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.green}   stopOpacity={0.3}/><stop offset="95%" stopColor={C.green}   stopOpacity={0}/></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                      <Area type="monotone" dataKey="created"  stroke={C.primary} fill="url(#gC)" strokeWidth={2} dot={false} />
                      <Area type="monotone" dataKey="resolved" stroke={C.green}   fill="url(#gR)" strokeWidth={2} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </Card>

              <Card title="Mean Time to Resolve (MTR)" subtitle="Avg resolution hours per period"
                actions={<ExportBtn onClick={() => exportCsv('mtr.csv', mtr as unknown as Record<string, unknown>[])} />}>
                {lm ? <div className="flex items-center justify-center h-56"><div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" /></div> : (
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={mtr as any[]} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                      <Tooltip content={<ChartTooltip formatter={(v) => `${v.toFixed(1)}h`} />} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                      <Line type="monotone" dataKey="avg_mtr"          name="Avg MTR"   stroke={C.violet} strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey="sla_target_hours" name="SLA Target" stroke={C.red}    strokeWidth={1.5} dot={false} strokeDasharray="5 5" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </Card>
            </div>

            {/* Response time + CSAT */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              <Card title="First Response Time" subtitle="Avg vs Median vs SLA target"
                actions={<ExportBtn onClick={() => exportCsv('response.csv', rt as unknown as Record<string, unknown>[])} />}>
                {lr ? <div className="flex items-center justify-center h-56"><div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" /></div> : (
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={rt as any[]} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                      <Tooltip content={<ChartTooltip formatter={(v) => `${v.toFixed(1)}h`} />} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                      <Line type="monotone" dataKey="avg_first_response_hours"    name="Avg"    stroke={C.amber} strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey="median_first_response_hours" name="Median" stroke={C.cyan}  strokeWidth={2}   dot={false} />
                      <Line type="monotone" dataKey="sla_target_hours"            name="Target" stroke={C.red}   strokeWidth={1.5} dot={false} strokeDasharray="5 5" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </Card>

              <Card title="CSAT Trend" subtitle="Customer satisfaction score per period"
                actions={<ExportBtn onClick={() => exportCsv('csat.csv', csat as unknown as Record<string, unknown>[])} />}>
                {lc ? <div className="flex items-center justify-center h-56"><div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" /></div> : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={csat as any[]} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={14}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 5]} tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                      <ReferenceLine y={4} stroke={C.green} strokeDasharray="4 4" />
                      <Tooltip content={<ChartTooltip formatter={(v) => `${v.toFixed(2)} / 5`} />} />
                      <Bar dataKey="avg_score" name="CSAT" radius={[4,4,0,0]}>
                        {csat.map((c, i) => (
                          <Cell key={i} fill={c.avg_score >= 4 ? C.green : c.avg_score >= 3 ? C.amber : C.red} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Card>
            </div>

            {/* Categories pie */}
            <Card title="Ticket Categories" subtitle="Distribution by category this period"
              actions={<ExportBtn onClick={() => exportCsv('categories.csv', cats as unknown as Record<string, unknown>[])} />}>
              {lcat ? <div className="flex items-center justify-center h-40"><div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" /></div> : cats.length === 0 ? (
                <p className="text-sm text-neutral-600 text-center py-10">No category data</p>
              ) : (
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width="40%" height={220}>
                    <PieChart>
                      <Pie data={cats as any[]} dataKey="count" nameKey="category" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={2}>
                        {cats.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v, n) => [`${v} tickets`, n]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex-1 grid grid-cols-2 gap-x-6 gap-y-1.5">
                    {cats.map((c, i) => (
                      <div key={c.category} className="flex items-center gap-2 text-xs">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        <span className="text-neutral-400 truncate flex-1">{c.category}</span>
                        <span className="text-neutral-300 font-medium">{c.percent}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </>
        )}

        {/* SLA TAB */}
        {tab === 'sla' && (
          <SlaSection from={params.from} to={params.to} granularity={params.granularity} />
        )}

        {/* AGENTS TAB */}
        {tab === 'agents' && (
          <AgentComparison agents={agents} loading={lag} />
        )}

        {/* HEAT MAP TAB */}
        {tab === 'heatmap' && (
          <PeakHoursHeatmap data={peaks} loading={lph} />
        )}
      </div>
    </div>
  );
}
