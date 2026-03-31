import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '@support/store';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  RadialBarChart, RadialBar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { clsx } from 'clsx';
import {
  useGetSummaryQuery, useGetVolumeQuery, useGetResponseTimeQuery,
  useGetSlaComplianceQuery, useGetCsatQuery, useGetCategoriesQuery,
  useGetAgentPerfQuery,
} from '../api/analyticsApi';
import { KpiCard, ChartCard, SlaGauge, ChartTooltip } from '../components/shared';

// ── Colour palette ───────────────────────────────────────────────────────────
const C = {
  primary:  '#6366f1',
  violet:   '#8b5cf6',
  green:    '#22c55e',
  amber:    '#f59e0b',
  blue:     '#3b82f6',
  red:      '#ef4444',
  neutral:  '#525252',
  faint:    '#1e1e2e',
};

const PIE_COLORS = [C.primary, C.violet, C.blue, C.green, C.amber, C.red, C.neutral];

type Range = '7d' | '30d' | '90d';

function rangeToParams(r: Range): { from: string; to: string; granularity: 'day' | 'week' | 'month' } {
  const to  = new Date();
  const from = new Date();
  if (r === '7d')  { from.setDate(from.getDate() - 7);  return { from: from.toISOString(), to: to.toISOString(), granularity: 'day' }; }
  if (r === '30d') { from.setDate(from.getDate() - 30); return { from: from.toISOString(), to: to.toISOString(), granularity: 'day' }; }
  from.setDate(from.getDate() - 90); return { from: from.toISOString(), to: to.toISOString(), granularity: 'week' };
}

function fmtNum(n: number, decimals = 0) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toFixed(decimals);
}
function fmtHours(h: number) {
  if (h < 1) return `${Math.round(h * 60)}m`;
  return `${h.toFixed(1)}h`;
}
function fmtPct(r: number) { return `${Math.round(r * 100)}%`; }

export default function DashboardPage() {
  const [range, setRange] = useState<Range>('30d');
  const user = useSelector((s: RootState) => s.auth.user);

  const params = useMemo(() => rangeToParams(range), [range]);

  const { data: summaryRes,   isLoading: ls } = useGetSummaryQuery({ from: params.from, to: params.to });
  const { data: volumeRes,    isLoading: lv } = useGetVolumeQuery(params);
  const { data: responseRes,  isLoading: lr } = useGetResponseTimeQuery(params);
  const { data: slaRes,       isLoading: lsl } = useGetSlaComplianceQuery({ from: params.from, to: params.to });
  const { data: csatRes,      isLoading: lc } = useGetCsatQuery(params);
  const { data: categoriesRes,isLoading: lcat } = useGetCategoriesQuery({ from: params.from, to: params.to });
  const { data: agentsRes,    isLoading: lag } = useGetAgentPerfQuery({ from: params.from, to: params.to });

  const summary    = summaryRes?.data;
  const volume     = volumeRes?.data ?? [];
  const response   = responseRes?.data ?? [];
  const sla        = slaRes?.data;
  const csat       = csatRes?.data ?? [];
  const categories = categoriesRes?.data ?? [];
  const agents     = agentsRes?.data ?? [];

  const RangeBtn = ({ v, label }: { v: Range; label: string }) => (
    <button onClick={() => setRange(v)}
      className={clsx('px-3 py-1 rounded-lg text-xs font-medium transition-all',
        range === v ? 'bg-primary-500/20 text-primary-300' : 'text-neutral-500 hover:text-neutral-300')}>
      {label}
    </button>
  );

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-800/60 bg-neutral-900/40 flex-shrink-0">
        <div>
          <h1 className="text-lg font-bold text-neutral-100">Dashboard</h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Welcome back, <span className="text-neutral-300">{user?.name ?? 'Agent'}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Range selector */}
          <div className="flex items-center bg-neutral-800/60 rounded-xl p-1 gap-0.5">
            <RangeBtn v="7d" label="7 days" />
            <RangeBtn v="30d" label="30 days" />
            <RangeBtn v="90d" label="90 days" />
          </div>

          <Link to="/tickets/new"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 text-white text-sm font-semibold hover:from-primary-400 hover:to-primary-500 transition-all shadow-lg shadow-primary-500/20">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            New Ticket
          </Link>
        </div>
      </div>

      <div className="flex-1 p-6 space-y-6 max-w-[1400px] mx-auto w-full">

        {/* ── KPI cards ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          <KpiCard
            label="Total Tickets" icon={<span className="text-base">🎫</span>}
            color="from-primary-500 to-violet-600"
            value={ls ? '—' : fmtNum(summary?.total_tickets ?? 0)}
            trend={summary?.change_percents?.total_tickets}
            sub="vs previous period"
            loading={ls}
          />
          <KpiCard
            label="Open Tickets" icon={<span className="text-base">📂</span>}
            color="from-blue-500 to-blue-700"
            value={ls ? '—' : fmtNum(summary?.open_tickets ?? 0)}
            sub="awaiting action"
            loading={ls}
          />
          <KpiCard
            label="Avg First Response" icon={<span className="text-base">⚡</span>}
            color="from-amber-500 to-orange-600"
            value={ls ? '—' : fmtHours(summary?.avg_first_response_hours ?? 0)}
            trend={summary?.change_percents?.avg_first_response_hours}
            sub="target: 4h"
            loading={ls}
          />
          <KpiCard
            label="SLA Compliance" icon={<span className="text-base">✅</span>}
            color="from-green-500 to-emerald-600"
            value={ls ? '—' : fmtPct(summary?.sla_compliance_rate ?? 0)}
            trend={summary?.change_percents?.sla_compliance_rate}
            sub="resolution SLA"
            loading={ls}
          />
          <KpiCard
            label="Avg CSAT" icon={<span className="text-base">⭐</span>}
            color="from-yellow-400 to-amber-600"
            value={ls ? '—' : (summary?.avg_csat_score ?? 0).toFixed(1)}
            trend={summary?.change_percents?.avg_csat_score}
            sub={`${summary?.csat_response_count ?? 0} responses`}
            loading={ls}
          />
        </div>

        {/* ── Ticket Volume + Response Time ─────────────────────────────── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

          {/* Ticket Volume area chart */}
          <ChartCard title="Ticket Volume" subtitle="Created vs Resolved over time" loading={lv}>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={volume} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="gCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={C.primary} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={C.primary} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={C.green} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={C.green} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="created"  stroke={C.primary} fill="url(#gCreated)"  strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="resolved" stroke={C.green}   fill="url(#gResolved)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Response time line chart */}
          <ChartCard title="First Response Time" subtitle="Avg hours vs SLA target" loading={lr}>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={response} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip formatter={(v) => `${v.toFixed(1)}h`} />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="avg_first_response_hours" stroke={C.amber}  strokeWidth={2.5} dot={false} name="Avg Response" />
                <Line type="monotone" dataKey="sla_target_hours"          stroke={C.red}    strokeWidth={1.5} dot={false} strokeDasharray="5 5" name="SLA Target" />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* ── SLA + CSAT + Categories ──────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

          {/* SLA Compliance */}
          <ChartCard title="SLA Compliance" subtitle="Breakdown by type" loading={lsl}>
            <div className="space-y-4 pt-2">
              <SlaGauge label="Overall Compliance"     rate={sla?.compliance_rate ?? 0} />
              <SlaGauge label="First Response"         rate={sla?.first_response_compliance ?? 0} />
              <SlaGauge label="Resolution"             rate={sla?.resolution_compliance ?? 0} />
              <div className="pt-3 border-t border-neutral-800/50 flex items-center justify-between text-xs">
                <span className="text-neutral-500">Compliant / Total</span>
                <span className="text-neutral-300 font-medium">
                  {sla?.compliant_tickets ?? 0} / {sla?.total_tickets ?? 0} tickets
                </span>
              </div>
            </div>
          </ChartCard>

          {/* CSAT trend bar */}
          <ChartCard title="CSAT Score" subtitle="Customer satisfaction over time" loading={lc}>
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={csat} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={14}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip formatter={(v) => `${v.toFixed(2)} / 5`} />} />
                <Bar dataKey="avg_score" name="CSAT" radius={[4, 4, 0, 0]}>
                  {csat.map((_, i) => <Cell key={i} fill={C.primary} fillOpacity={0.8} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Category pie */}
          <ChartCard title="Ticket Categories" subtitle="Distribution this period" loading={lcat}>
            {categories.length === 0 ? (
              <div className="flex items-center justify-center h-48 text-neutral-600 text-sm">No data</div>
            ) : (
              <div className="flex items-center gap-4 h-48">
                <ResponsiveContainer width="55%" height="100%">
                  <PieChart>
                    <Pie data={categories} dataKey="count" nameKey="category"
                      cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2}>
                      {categories.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [`${v} tickets`, n]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-1.5 text-xs overflow-y-auto max-h-44">
                  {categories.slice(0, 7).map((c, i) => (
                    <div key={c.category} className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-neutral-400 truncate flex-1">{c.category}</span>
                      <span className="text-neutral-300 font-medium">{c.percent}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </ChartCard>
        </div>

        {/* ── Agent leaderboard ────────────────────────────────────────── */}
        <ChartCard title="Agent Performance" subtitle="Ranked by resolved tickets" loading={lag} minHeight="min-h-[60px]">
          {agents.length === 0 ? (
            <p className="text-sm text-neutral-600 py-6 text-center">No agent data for this period</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-neutral-800/60 text-neutral-500 text-left">
                    <th className="pb-2 pr-4 font-medium">#</th>
                    <th className="pb-2 pr-4 font-medium">Agent</th>
                    <th className="pb-2 pr-4 font-medium text-right">Resolved</th>
                    <th className="pb-2 pr-4 font-medium text-right">Open</th>
                    <th className="pb-2 pr-4 font-medium text-right">Avg Response</th>
                    <th className="pb-2 pr-4 font-medium text-right">SLA %</th>
                    <th className="pb-2 font-medium text-right">CSAT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/40">
                  {agents.slice(0, 10).map((a, i) => (
                    <tr key={a.agent_id} className="hover:bg-neutral-800/20 transition-colors">
                      <td className="py-2.5 pr-4 text-neutral-600 font-mono">{i + 1}</td>
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-2">
                          {a.agent_avatar
                            ? <img src={a.agent_avatar} alt="" className="w-6 h-6 rounded-full" />
                            : <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-500 to-violet-600 flex items-center justify-center text-[10px] text-white font-bold">{a.agent_name.charAt(0)}</div>
                          }
                          <span className="text-neutral-300 font-medium">{a.agent_name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 text-right text-green-400 font-semibold">{a.resolved_tickets}</td>
                      <td className="py-2.5 pr-4 text-right text-neutral-400">{a.open_tickets}</td>
                      <td className="py-2.5 pr-4 text-right text-neutral-400">{fmtHours(a.avg_first_response_hours)}</td>
                      <td className="py-2.5 pr-4 text-right">
                        <span className={clsx('font-semibold', a.sla_compliance_rate >= 0.9 ? 'text-green-400' : a.sla_compliance_rate >= 0.7 ? 'text-amber-400' : 'text-red-400')}>
                          {fmtPct(a.sla_compliance_rate)}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        <span className={clsx('font-semibold', a.avg_csat_score >= 4 ? 'text-yellow-400' : a.avg_csat_score >= 3 ? 'text-neutral-300' : 'text-red-400')}>
                          {a.avg_csat_score > 0 ? `${a.avg_csat_score.toFixed(1)}★` : '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ChartCard>

      </div>
    </div>
  );
}
