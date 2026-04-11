import { clsx } from 'clsx';

// ── KPI Card ─────────────────────────────────────────────────────────────────
interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  trend?: number;        // positive = good, negative = bad
  icon: React.ReactNode;
  color?: string;        // gradient class
  loading?: boolean;
}

export function KpiCard({ label, value, sub, trend, icon, color = 'from-primary-500 to-primary-700', loading }: KpiCardProps) {
  if (loading) {
    return (
      <div className="kpi-card rounded-2xl border border-neutral-800/60 bg-neutral-900/60 p-5 space-y-3 animate-pulse">
        <div className="h-4 bg-neutral-800 rounded w-2/3" />
        <div className="h-8 bg-neutral-800 rounded w-1/3" />
        <div className="h-3 bg-neutral-800 rounded w-1/2" />
      </div>
    );
  }

  const trendPositive = trend !== undefined && trend >= 0;
  const trendColor    = trend === undefined ? '' : trendPositive ? 'text-green-400' : 'text-red-400';

  return (
    <div className="kpi-card rounded-2xl border border-neutral-800/60 bg-neutral-900/60 p-5 hover:border-neutral-700/60 transition-all group">
      <div className="flex items-start justify-between mb-4">
        <p className="text-xs font-medium text-neutral-500 uppercase tracking-wide">{label}</p>
        <div className={clsx('w-9 h-9 rounded-xl bg-gradient-to-br flex items-center justify-center text-white flex-shrink-0', color)}>
          {icon}
        </div>
      </div>
      <p className="text-3xl font-bold text-neutral-100 tracking-tight">{value}</p>
      <div className="flex items-center gap-2 mt-1.5">
        {trend !== undefined && (
          <span className={clsx('text-xs font-medium flex items-center gap-0.5', trendColor)}>
            {trendPositive ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}%
          </span>
        )}
        {sub && <span className="text-xs text-neutral-500">{sub}</span>}
      </div>
    </div>
  );
}

// ── Chart container ───────────────────────────────────────────────────────────
interface ChartCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  loading?: boolean;
  minHeight?: string;
}

export function ChartCard({ title, subtitle, children, actions, loading, minHeight = 'min-h-[260px]' }: ChartCardProps) {
  return (
    <div className="section-enter rounded-2xl border border-neutral-800/60 bg-neutral-900/60 p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-neutral-200">{title}</h3>
          {subtitle && <p className="text-xs text-neutral-500 mt-0.5">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {loading ? (
        <div className={clsx('flex items-center justify-center', minHeight)}>
          <div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className={minHeight}>{children}</div>
      )}
    </div>
  );
}

// ── SLA gauge bar ─────────────────────────────────────────────────────────────
export function SlaGauge({ rate, label }: { rate: number; label: string }) {
  const pct = Math.round(rate * 100);
  const color = pct >= 90 ? 'bg-green-500' : pct >= 70 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-neutral-400">{label}</span>
        <span className={clsx('font-semibold', pct >= 90 ? 'text-green-400' : pct >= 70 ? 'text-amber-400' : 'text-red-400')}>{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
        <div className={clsx('h-full rounded-full transition-all duration-700', color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ── Recharts custom tooltip ───────────────────────────────────────────────────
export function ChartTooltip({ active, payload, label, formatter }: {
  active?: boolean; payload?: Array<{ name: string; value: number; color: string }>;
  label?: string; formatter?: (v: number, name: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <p className="font-semibold text-neutral-300 mb-1.5">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
          <span className="text-neutral-400 capitalize">{p.name}:</span>
          <span className="font-medium text-neutral-200 ml-auto pl-3">
            {formatter ? formatter(p.value, p.name) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Skeleton ─────────────────────────────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('bg-neutral-800 rounded animate-pulse', className)} />;
}
