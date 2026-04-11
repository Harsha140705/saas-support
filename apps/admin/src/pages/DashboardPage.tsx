import { useMemo } from 'react';
import { clsx } from 'clsx';
import {
  Users, Building2, Layers, Timer, TrendingUp,
  Activity, ShieldCheck, Clock,
} from 'lucide-react';
import { useListUsersQuery } from '../api/adminApi';
import { useListTeamsQuery } from '../api/adminApi';
import { useListBlocksQuery } from '../api/adminApi';
import { useListSlaQuery } from '../api/adminApi';
import { useListAuditQuery } from '../api/adminApi';
import { KpiCard, RiskBadge } from '../components/shared';
import { formatRelative } from '@support/utils';

// ── Inline SVG Sparkline ───────────────────────────────────────────────────────
function Sparkline({ data, color = '#6366f1' }: { data: number[]; color?: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const w = 120;
  const h = 36;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return `${x},${y}`;
  });
  const path = `M ${pts.join(' L ')}`;
  const area = `${path} L ${w},${h} L 0,${h} Z`;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
      <path d={area} fill={`${color}18`} />
      <path d={path} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1].split(',')[0]} cy={pts[pts.length - 1].split(',')[1]} r="3" fill={color} />
    </svg>
  );
}

// ── Inline horizontal bar chart ───────────────────────────────────────────────
function BarChart({ data }: { data: { label: string; value: number; color: string }[] }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="space-y-3">
      {data.map(({ label, value, color }) => (
        <div key={label}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-slate-600 font-medium capitalize">{label}</span>
            <span className="text-xs font-bold text-slate-700">{value}</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${(value / max) * 100}%`, backgroundColor: color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Action color ──────────────────────────────────────────────────────────────
const ACTION_COLOR: Record<string, string> = {
  create: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  update: 'text-blue-600 bg-blue-50 border-blue-200',
  delete: 'text-red-600 bg-red-50 border-red-200',
  login:  'text-violet-600 bg-violet-50 border-violet-200',
};
function actionCls(action: string) {
  for (const [key, cls] of Object.entries(ACTION_COLOR)) {
    if (action.includes(key)) return cls;
  }
  return 'text-slate-600 bg-slate-50 border-slate-200';
}

// ── Dashboard Page ────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { data: usersData,  isLoading: usersLoading  } = useListUsersQuery({});
  const { data: teamsData,  isLoading: teamsLoading  } = useListTeamsQuery();
  const { data: blocksData, isLoading: blocksLoading } = useListBlocksQuery();
  const { data: slaData,    isLoading: slaLoading    } = useListSlaQuery();
  const { data: auditData,  isLoading: auditLoading  } = useListAuditQuery({ page: 1 });

  const users   = usersData?.data  ?? [];
  const teams   = teamsData?.data  ?? [];
  const blocks  = blocksData?.data ?? [];
  const slaPolicies = slaData?.data ?? [];
  const auditEvents = auditData?.data ?? [];

  // Compute sparkline data — users by signup date (last 7 buckets)
  const userSparkline = useMemo(() => {
    if (users.length === 0) return [0, 0, 0, 0, 0, 0, users.length];
    const buckets = Array(7).fill(0);
    const now = Date.now();
    users.forEach(u => {
      const daysAgo = Math.floor((now - new Date(u.created_at).getTime()) / 86400000);
      const idx = Math.min(6 - Math.min(daysAgo, 6), 6);
      buckets[idx]++;
    });
    // cumulative
    for (let i = 1; i < buckets.length; i++) buckets[i] += buckets[i - 1];
    return buckets;
  }, [users]);

  // SLA priority distribution for bar chart
  const slaBarData = useMemo(() => {
    const counts: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };
    (slaPolicies ?? []).forEach(p => { if (p.priority in counts) counts[p.priority]++; });
    return [
      { label: 'Critical', value: counts.critical, color: '#ef4444' },
      { label: 'High',     value: counts.high,     color: '#f59e0b' },
      { label: 'Medium',   value: counts.medium,   color: '#3b82f6' },
      { label: 'Low',      value: counts.low,       color: '#94a3b8' },
    ];
  }, [slaPolicies]);

  const totalUnits   = blocks.reduce((s, b) => s + (b.unit_count ?? 0), 0);
  const activeBlocks = blocks.filter(b => b.is_active).length;
  const defaultSla   = slaPolicies.find(p => p.is_default);
  const activeUsers  = users.filter(u => u.status === 'active').length;

  // Recent users (last 3)
  const recentUsers = [...users]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 4);

  const AVATAR_COLORS = [
    'bg-primary-100 text-primary-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700',
    'bg-violet-100 text-violet-700',
  ];

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-slate-50">
      {/* Header */}
      <div className="page-header bg-white flex-shrink-0">
        <div>
          <h1 className="text-base font-bold text-slate-800">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-emerald-700">System Operational</span>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 space-y-6 admin-in">
        {/* KPI Grid */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard
            label="Total Users"
            value={users.length}
            icon={<Users className="w-4.5 h-4.5" />}
            color="primary"
            loading={usersLoading}
            trend={{ value: `${activeUsers} active`, direction: 'up' }}
          />
          <KpiCard
            label="Active Teams"
            value={teams.length}
            icon={<Building2 className="w-4.5 h-4.5" />}
            color="violet"
            loading={teamsLoading}
            trend={{ value: `${teams.reduce((s, t) => s + t.member_ids.length, 0)} members total`, direction: 'neutral' }}
          />
          <KpiCard
            label="Blocks / Units"
            value={`${activeBlocks} / ${totalUnits}`}
            icon={<Layers className="w-4.5 h-4.5" />}
            color="sky"
            loading={blocksLoading}
            trend={{ value: `${blocks.length - activeBlocks} inactive`, direction: 'neutral' }}
          />
          <KpiCard
            label="SLA Policies"
            value={slaPolicies.length}
            icon={<Timer className="w-4.5 h-4.5" />}
            color="amber"
            loading={slaLoading}
            trend={{ value: defaultSla ? `Default: ${defaultSla.name}` : 'No default set', direction: defaultSla ? 'up' : 'neutral' }}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* User Growth Sparkline */}
          <div className="admin-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800">User Growth</h3>
                <p className="text-xs text-slate-400 mt-0.5">Cumulative signups over 7 days</p>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-primary-50 rounded-lg border border-primary-100">
                <TrendingUp className="w-3.5 h-3.5 text-primary-500" />
                <span className="text-xs font-semibold text-primary-700">{users.length} total</span>
              </div>
            </div>
            {usersLoading ? (
              <div className="h-10 skeleton" />
            ) : (
              <div className="flex items-end justify-between gap-2">
                <Sparkline data={userSparkline} color="#6366f1" />
                <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-right flex-shrink-0">
                  <div>
                    <p className="text-lg font-bold text-slate-800">{users.filter(u => u.role === 'admin').length}</p>
                    <p className="text-[10px] text-slate-400">Admins</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-800">{users.filter(u => u.role === 'agent').length}</p>
                    <p className="text-[10px] text-slate-400">Agents</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-800">{users.filter(u => u.role === 'customer').length}</p>
                    <p className="text-[10px] text-slate-400">Customers</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-800">{users.filter(u => u.status === 'suspended').length}</p>
                    <p className="text-[10px] text-slate-400">Suspended</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SLA priority distribution */}
          <div className="admin-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800">SLA Coverage</h3>
                <p className="text-xs text-slate-400 mt-0.5">Policies by priority level</p>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 rounded-lg border border-amber-100">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-xs font-semibold text-amber-700">{slaPolicies.length} policies</span>
              </div>
            </div>
            {slaLoading ? (
              <div className="space-y-3">
                {[1,2,3,4].map(i => <div key={i} className="h-6 skeleton" />)}
              </div>
            ) : slaPolicies.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">No SLA policies configured</p>
            ) : (
              <BarChart data={slaBarData} />
            )}
          </div>
        </div>

        {/* Bottom Row: Activity + Recent Users */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Recent Audit Events */}
          <div className="xl:col-span-2 admin-card">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-bold text-slate-800">Recent Activity</h3>
              </div>
              <span className="text-xs text-slate-400">Audit log</span>
            </div>
            <div className="divide-y divide-slate-50">
              {auditLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="px-5 py-3 flex items-center gap-3">
                    <div className="w-8 h-8 skeleton rounded-lg flex-shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 skeleton w-3/4" />
                      <div className="h-3 skeleton w-1/2" />
                    </div>
                  </div>
                ))
              ) : auditEvents.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-400">No recent activity</div>
              ) : (
                auditEvents.slice(0, 5).map(ev => (
                  <div key={ev.id} className="px-5 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors">
                    <span className={clsx('text-[10px] font-bold px-2 py-0.5 rounded border flex-shrink-0 mt-0.5', actionCls(ev.action))}>
                      {ev.action.split('.').pop()?.toUpperCase().slice(0, 6)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-700 truncate">{ev.actor_name}</p>
                      <p className="text-[11px] text-slate-400 truncate">{ev.action} · {ev.resource_type}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <RiskBadge level={ev.risk_level} />
                      <span className="text-[11px] text-slate-400">{formatRelative(ev.created_at)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Users */}
          <div className="admin-card">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-bold text-slate-800">Recent Users</h3>
              </div>
              <span className="text-xs text-slate-400">Latest joined</span>
            </div>
            <div className="divide-y divide-slate-50">
              {usersLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="px-5 py-3 flex items-center gap-3">
                    <div className="w-8 h-8 skeleton rounded-full flex-shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 skeleton w-2/3" />
                      <div className="h-3 skeleton w-1/2" />
                    </div>
                  </div>
                ))
              ) : recentUsers.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-400">No users yet</div>
              ) : (
                recentUsers.map((u, i) => (
                  <div key={u.id} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors">
                    <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0', AVATAR_COLORS[i % AVATAR_COLORS.length])}>
                      {u.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-700 truncate">{u.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">{u.role}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Clock className="w-3 h-3 text-slate-300" />
                      <span className="text-[11px] text-slate-400">{formatRelative(u.created_at)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
