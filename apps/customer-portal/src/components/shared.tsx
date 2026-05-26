import { clsx } from 'clsx';
import type { TicketPriority, TicketStatus } from '@support/types';

export function StatusChip({ status }: { status: TicketStatus }) {
  return (
    <span
      className={clsx(
        'px-2.5 py-1 text-xs font-semibold uppercase tracking-wider rounded-md border',
        status === 'open' && 'bg-amber-500/10 text-amber-500 border-amber-500/20',
        status === 'in_progress' && 'bg-blue-500/10 text-blue-400 border-blue-500/20',
        status === 'resolved' && 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
        !['open', 'in_progress', 'resolved'].includes(status) &&
          'bg-neutral-800 text-neutral-400 border-neutral-700',
      )}
    >
      {String(status).replace('_', ' ')}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span className="text-xs font-medium uppercase tracking-wider text-neutral-400">{priority}</span>
  );
}
