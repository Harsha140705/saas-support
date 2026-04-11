import { clsx } from 'clsx';
import { X, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

// ── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ title, onClose, children, width = 'max-w-lg' }: {
  title: string; onClose: () => void; children: React.ReactNode; width?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
      <div className={clsx('w-full rounded-2xl border border-slate-200 bg-white shadow-2xl admin-in', width)}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ── Confirm dialog ────────────────────────────────────────────────────────────
export function ConfirmModal({ title, message, onConfirm, onCancel, danger = true }: {
  title: string; message: string; onConfirm: () => void; onCancel: () => void; danger?: boolean;
}) {
  return (
    <Modal title={title} onClose={onCancel} width="max-w-sm">
      <div className="flex items-start gap-3 mb-5">
        {danger
          ? <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          : <Info className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" />}
        <p className="text-sm text-slate-600">{message}</p>
      </div>
      <div className="flex justify-end gap-2">
        <button onClick={onCancel} className="px-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 transition-all font-medium">
          Cancel
        </button>
        <button onClick={onConfirm}
          className={clsx('px-4 py-2 rounded-xl text-xs font-semibold transition-all', danger
            ? 'bg-red-500 text-white hover:bg-red-600 shadow-sm'
            : 'bg-primary-500 text-white hover:bg-primary-600 shadow-sm')}>
          {danger ? 'Delete' : 'Confirm'}
        </button>
      </div>
    </Modal>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────
type BadgeVariant = 'green' | 'red' | 'amber' | 'blue' | 'violet' | 'neutral';
const badgeCls: Record<BadgeVariant, string> = {
  green:   'bg-emerald-50 text-emerald-700 border-emerald-200',
  red:     'bg-red-50 text-red-700 border-red-200',
  amber:   'bg-amber-50 text-amber-700 border-amber-200',
  blue:    'bg-blue-50 text-blue-700 border-blue-200',
  violet:  'bg-violet-50 text-violet-700 border-violet-200',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function Badge({ children, variant = 'neutral' }: { children: React.ReactNode; variant?: BadgeVariant }) {
  return (
    <span className={clsx('inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border uppercase tracking-wide', badgeCls[variant])}>
      {children}
    </span>
  );
}

// ── Role badge ────────────────────────────────────────────────────────────────
const ROLE_VARIANT: Record<string, BadgeVariant> = {
  super_admin: 'red', admin: 'violet', supervisor: 'blue', agent: 'green', customer: 'neutral',
};
export function RoleBadge({ role }: { role: string }) {
  return <Badge variant={ROLE_VARIANT[role] ?? 'neutral'}>{role.replace('_', ' ')}</Badge>;
}

// ── Status badge ──────────────────────────────────────────────────────────────
export function StatusBadge({ status }: { status: string }) {
  const v: BadgeVariant = status === 'active' ? 'green' : status === 'suspended' ? 'red' : status === 'pending' ? 'amber' : 'neutral';
  return <Badge variant={v}>{status}</Badge>;
}

// ── Priority badge ────────────────────────────────────────────────────────────
const PRI_VARIANT: Record<string, BadgeVariant> = { critical: 'red', high: 'amber', medium: 'blue', low: 'neutral' };
export function PriorityBadge({ priority }: { priority: string }) {
  return <Badge variant={PRI_VARIANT[priority] ?? 'neutral'}>{priority}</Badge>;
}

// ── Risk badge ────────────────────────────────────────────────────────────────
const RISK_VARIANT: Record<string, BadgeVariant> = { critical: 'red', high: 'amber', medium: 'blue', low: 'neutral' };
export function RiskBadge({ level }: { level: string }) {
  return <Badge variant={RISK_VARIANT[level] ?? 'neutral'}>{level}</Badge>;
}

// ── Empty state ───────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, message, action }: {
  icon: string; title: string; message?: string; action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-2xl shadow-sm">{icon}</div>
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {message && <p className="text-xs text-slate-400 max-w-xs leading-relaxed">{message}</p>}
      {action}
    </div>
  );
}

// ── Generic field wrapper ─────────────────────────────────────────────────────
export function Field({ label, error, children, hint }: { label: string; error?: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
      {error && <p className="error-msg">{error}</p>}
    </div>
  );
}

// ── Page section card ─────────────────────────────────────────────────────────
export function Section({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={clsx('admin-card', className)}>
      {children}
    </div>
  );
}

// ── Action button ─────────────────────────────────────────────────────────────
export function Btn({ children, onClick, variant = 'primary', size = 'md', disabled, type = 'button', className }: {
  children: React.ReactNode; onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md'; disabled?: boolean; type?: 'button' | 'submit';
  className?: string;
}) {
  const base = 'inline-flex items-center gap-1.5 font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed';
  const sizeMap = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-sm' };
  const varMap = {
    primary:   'bg-gradient-to-r from-primary-500 to-primary-600 text-white hover:from-primary-400 hover:to-primary-500 shadow-sm hover:shadow-md',
    secondary: 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300 shadow-sm',
    danger:    'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100',
    ghost:     'text-slate-500 hover:text-slate-700 hover:bg-slate-100',
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={clsx(base, sizeMap[size], varMap[variant], className)}>
      {children}
    </button>
  );
}

// ── Skeleton row ──────────────────────────────────────────────────────────────
export function SkeletonRow({ cols = 5 }: { cols?: number }) {
  return (
    <tr className="border-b border-slate-100 animate-pulse">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="py-3 px-4"><div className="h-3.5 bg-slate-200 rounded-md w-3/4" /></td>
      ))}
    </tr>
  );
}

// ── KPI Card ──────────────────────────────────────────────────────────────────
export function KpiCard({ label, value, icon, trend, color = 'primary', loading }: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: { value: string; direction: 'up' | 'down' | 'neutral' };
  color?: 'primary' | 'green' | 'amber' | 'violet' | 'sky';
  loading?: boolean;
}) {
  const colorMap = {
    primary: 'bg-primary-50 text-primary-600',
    green:   'bg-emerald-50 text-emerald-600',
    amber:   'bg-amber-50 text-amber-600',
    violet:  'bg-violet-50 text-violet-600',
    sky:     'bg-sky-50 text-sky-600',
  };
  const trendColor = trend?.direction === 'up' ? 'text-emerald-600' : trend?.direction === 'down' ? 'text-red-500' : 'text-slate-400';

  return (
    <div className="kpi-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</span>
        <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center', colorMap[color])}>
          {icon}
        </div>
      </div>
      {loading ? (
        <div className="h-8 w-24 skeleton" />
      ) : (
        <p className="text-2xl font-bold text-slate-800 tabular-nums">{value}</p>
      )}
      {trend && !loading && (
        <p className={clsx('text-xs font-medium', trendColor)}>
          {trend.direction === 'up' ? '↑' : trend.direction === 'down' ? '↓' : '—'} {trend.value}
        </p>
      )}
    </div>
  );
}

// ── Page Header ───────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, actions }: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        <h1 className="text-base font-bold text-slate-800">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// ── Toast notification ────────────────────────────────────────────────────────
export function Toast({ message, type = 'success', onClose }: {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}) {
  const styles = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    error:   'bg-red-50 border-red-200 text-red-800',
    info:    'bg-blue-50 border-blue-200 text-blue-800',
  };
  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
    error:   <AlertTriangle className="w-4 h-4 text-red-500" />,
    info:    <Info className="w-4 h-4 text-blue-500" />,
  };
  return (
    <div className={clsx('fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg animate-slide-in-up', styles[type])}>
      {icons[type]}
      <span className="text-sm font-medium">{message}</span>
      <button onClick={onClose} className="ml-2 opacity-60 hover:opacity-100">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ── useToast hook ─────────────────────────────────────────────────────────────
import { useState, useCallback } from 'react';

export function useToast() {
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const ToastContainer = toast
    ? <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
    : null;

  return { showToast, ToastContainer };
}

// ── Detail Drawer ─────────────────────────────────────────────────────────────
export function Drawer({ title, onClose, children, width = 'w-[480px]' }: {
  title: string; onClose: () => void; children: React.ReactNode; width?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex" onClick={onClose}>
      <div className="flex-1 bg-slate-900/30 backdrop-blur-sm" />
      <div
        className={clsx('h-full bg-white border-l border-slate-200 shadow-2xl flex flex-col animate-slide-in-right', width)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
