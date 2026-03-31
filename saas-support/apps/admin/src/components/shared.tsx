import { clsx } from 'clsx';

// ── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ title, onClose, children, width = 'max-w-lg' }: {
  title: string; onClose: () => void; children: React.ReactNode; width?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className={clsx('w-full rounded-2xl border border-neutral-700/60 bg-neutral-900 shadow-2xl', width)}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60">
          <h2 className="text-sm font-semibold text-neutral-100">{title}</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-all">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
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
      <p className="text-sm text-neutral-400 mb-5">{message}</p>
      <div className="flex justify-end gap-2">
        <button onClick={onCancel} className="px-4 py-2 rounded-xl border border-neutral-700/50 text-xs text-neutral-400 hover:border-neutral-600 transition-all">
          Cancel
        </button>
        <button onClick={onConfirm}
          className={clsx('px-4 py-2 rounded-xl text-xs font-semibold transition-all', danger
            ? 'bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20'
            : 'bg-primary-500 text-white hover:bg-primary-400')}>
          {danger ? 'Delete' : 'Confirm'}
        </button>
      </div>
    </Modal>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────
type BadgeVariant = 'green' | 'red' | 'amber' | 'blue' | 'violet' | 'neutral';
const badgeCls: Record<BadgeVariant, string> = {
  green:   'bg-green-500/15 text-green-300 border-green-500/25',
  red:     'bg-red-500/15 text-red-300 border-red-500/25',
  amber:   'bg-amber-500/15 text-amber-300 border-amber-500/25',
  blue:    'bg-blue-500/15 text-blue-300 border-blue-500/25',
  violet:  'bg-violet-500/15 text-violet-300 border-violet-500/25',
  neutral: 'bg-neutral-700/30 text-neutral-400 border-neutral-700/50',
};

export function Badge({ children, variant = 'neutral' }: { children: React.ReactNode; variant?: BadgeVariant }) {
  return (
    <span className={clsx('inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border', badgeCls[variant])}>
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
      <div className="w-14 h-14 rounded-2xl bg-neutral-800/60 flex items-center justify-center text-2xl">{icon}</div>
      <p className="text-sm font-medium text-neutral-300">{title}</p>
      {message && <p className="text-xs text-neutral-600 max-w-xs">{message}</p>}
      {action}
    </div>
  );
}

// ── Generic field wrapper ─────────────────────────────────────────────────────
export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="error-msg">{error}</p>}
    </div>
  );
}

// ── Page section card ─────────────────────────────────────────────────────────
export function Section({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={clsx('admin-in rounded-2xl border border-neutral-800/60 bg-neutral-900/60', className)}>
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
    primary:   'bg-gradient-to-r from-primary-500 to-primary-600 text-white hover:from-primary-400 hover:to-primary-500 shadow-lg shadow-primary-500/20',
    secondary: 'border border-neutral-700/50 text-neutral-400 hover:border-neutral-600 hover:text-neutral-200',
    danger:    'bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20',
    ghost:     'text-neutral-500 hover:text-neutral-300',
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
    <tr className="border-t border-neutral-800/40 animate-pulse">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="py-3 pr-4"><div className="h-3.5 bg-neutral-800 rounded w-3/4" /></td>
      ))}
    </tr>
  );
}
