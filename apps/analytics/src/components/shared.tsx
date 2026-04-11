import { clsx } from 'clsx';

// ── Chart tooltip ─────────────────────────────────────────────────────────────
export function ChartTooltip({ active, payload, label, formatter }: {
  active?: boolean; payload?: Array<{ name: string; value: number; color: string }>;
  label?: string; formatter?: (v: number, name: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <p className="font-semibold text-neutral-300 mb-1.5 truncate max-w-[180px]">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
          <span className="text-neutral-400 capitalize text-[11px]">{p.name.replace(/_/g, ' ')}:</span>
          <span className="font-medium text-neutral-200 ml-auto pl-3">
            {formatter ? formatter(p.value, p.name) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Card wrapper ──────────────────────────────────────────────────────────────
export function Card({ title, subtitle, children, actions, className }: {
  title: string; subtitle?: string; children: React.ReactNode;
  actions?: React.ReactNode; className?: string;
}) {
  return (
    <div className={clsx('section-in rounded-2xl border border-neutral-800/60 bg-neutral-900/60 p-5', className)}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-neutral-200">{title}</h3>
          {subtitle && <p className="text-xs text-neutral-500 mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex-shrink-0">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

// ── Loading spinner ───────────────────────────────────────────────────────────
export function Spinner({ size = 8 }: { size?: number }) {
  return (
    <div className={`w-${size} h-${size} rounded-full border-2 border-primary-500 border-t-transparent animate-spin`} />
  );
}

// ── Loading placeholder ───────────────────────────────────────────────────────
export function ChartPlaceholder({ height = 240 }: { height?: number }) {
  return (
    <div style={{ height }} className="flex items-center justify-center">
      <Spinner size={8} />
    </div>
  );
}

// ── Stat pill ─────────────────────────────────────────────────────────────────
export function StatPill({ label, value, color = 'text-neutral-200' }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl bg-neutral-800/50 px-4 py-3 border border-neutral-700/40">
      <span className={clsx('text-xl font-bold', color)}>{value}</span>
      <span className="text-[10px] uppercase tracking-wide text-neutral-500 mt-0.5">{label}</span>
    </div>
  );
}

// ── Export CSV helper ─────────────────────────────────────────────────────────
export function exportCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvContent = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(',')),
  ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── Export button ─────────────────────────────────────────────────────────────
export function ExportBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-700/50 text-xs text-neutral-400 hover:border-neutral-600 hover:text-neutral-200 transition-all">
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
      </svg>
      Export CSV
    </button>
  );
}
