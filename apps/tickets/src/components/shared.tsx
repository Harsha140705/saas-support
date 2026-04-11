import { clsx } from 'clsx';
import { TicketStatus, TicketPriority, type SlaState } from '@support/types';

// ── Status chip ────────────────────────────────────────────────────────────
const statusLabel: Record<TicketStatus, string> = {
  [TicketStatus.Open]:       'Open',
  [TicketStatus.Pending]:    'Pending',
  [TicketStatus.InProgress]: 'In Progress',
  [TicketStatus.OnHold]:     'On Hold',
  [TicketStatus.Resolved]:   'Resolved',
  [TicketStatus.Closed]:     'Closed',
  [TicketStatus.Reopened]:   'Reopened',
};

export function StatusChip({ status }: { status: TicketStatus }) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium', `chip-${status}`)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {statusLabel[status]}
    </span>
  );
}

// ── Priority badge ─────────────────────────────────────────────────────────
const priorityMeta: Record<TicketPriority, { label: string; icon: string }> = {
  [TicketPriority.Critical]: { label: 'Critical', icon: '🔴' },
  [TicketPriority.Urgent]:   { label: 'Urgent',   icon: '🚨' },
  [TicketPriority.High]:     { label: 'High',     icon: '🟠' },
  [TicketPriority.Medium]:   { label: 'Medium',   icon: '🟡' },
  [TicketPriority.Low]:      { label: 'Low',      icon: '🔵' },
};

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const meta = priorityMeta[priority];
  return (
    <span className={clsx('inline-flex items-center gap-1 text-xs font-medium', `priority-${priority}`)}>
      <span>{meta.icon}</span>
      {meta.label}
    </span>
  );
}

// ── SLA indicator ──────────────────────────────────────────────────────────
export function SlaIndicator({ sla }: { sla: SlaState }) {
  const breached = sla.isResolutionBreached;
  const dueAt = sla.resolutionDueAt;

  if (!dueAt) return null;

  const due = new Date(dueAt);
  const now = new Date();
  const minutesLeft = Math.round((due.getTime() - now.getTime()) / 60000);

  if (breached) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-red-400 font-medium">
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
        </svg>
        SLA Breached
      </span>
    );
  }

  if (minutesLeft < 60) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-amber-400 font-medium">
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
        </svg>
        {minutesLeft < 1 ? '< 1 min' : `${minutesLeft}m`} left
      </span>
    );
  }

  return null;
}

// ── Avatar ─────────────────────────────────────────────────────────────────
export function Avatar({ name, url, size = 6 }: { name: string; url?: string | null; size?: number }) {
  if (url) {
    return <img src={url} alt={name} className={`w-${size} h-${size} rounded-full object-cover ring-1 ring-neutral-700`} />;
  }
  return (
    <div className={`w-${size} h-${size} rounded-full bg-gradient-to-br from-primary-500 to-violet-600 flex items-center justify-center text-white font-bold flex-shrink-0`}
      style={{ fontSize: `${size * 2.5}px` }}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, message, action }: {
  icon?: React.ReactNode;
  title: string;
  message?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
      {icon && <div className="text-5xl opacity-40">{icon}</div>}
      <div>
        <p className="text-base font-semibold text-neutral-300">{title}</p>
        {message && <p className="text-sm text-neutral-500 mt-1 max-w-sm">{message}</p>}
      </div>
      {action}
    </div>
  );
}

// ── Skeleton loader ────────────────────────────────────────────────────────
export function TicketRowSkeleton() {
  return (
    <div className="flex items-center gap-4 p-4 border-b border-neutral-800/50">
      <div className="skeleton h-4 w-12 rounded" />
      <div className="flex-1 space-y-2">
        <div className="skeleton h-4 w-3/4 rounded" />
        <div className="skeleton h-3 w-1/3 rounded" />
      </div>
      <div className="skeleton h-6 w-20 rounded-full" />
      <div className="skeleton h-6 w-16 rounded-full" />
    </div>
  );
}
