import { TicketStatus, TicketPriority } from '@support/types';

// ─── Status mappings ──────────────────────────────────────────────────────────

export interface ColorConfig {
  bg: string;
  text: string;
  border: string;
  dot: string;
  darkBg: string;
  darkText: string;
}

const STATUS_COLOR_MAP: Record<TicketStatus, ColorConfig> = {
  [TicketStatus.Open]: {
    bg: 'bg-blue-100',
    text: 'text-blue-700',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
    darkBg: 'dark:bg-blue-900/30',
    darkText: 'dark:text-blue-300',
  },
  [TicketStatus.Pending]: {
    bg: 'bg-amber-100',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    darkBg: 'dark:bg-amber-900/30',
    darkText: 'dark:text-amber-300',
  },
  [TicketStatus.InProgress]: {
    bg: 'bg-violet-100',
    text: 'text-violet-700',
    border: 'border-violet-200',
    dot: 'bg-violet-500',
    darkBg: 'dark:bg-violet-900/30',
    darkText: 'dark:text-violet-300',
  },
  [TicketStatus.OnHold]: {
    bg: 'bg-orange-100',
    text: 'text-orange-700',
    border: 'border-orange-200',
    dot: 'bg-orange-500',
    darkBg: 'dark:bg-orange-900/30',
    darkText: 'dark:text-orange-300',
  },
  [TicketStatus.Resolved]: {
    bg: 'bg-green-100',
    text: 'text-green-700',
    border: 'border-green-200',
    dot: 'bg-green-500',
    darkBg: 'dark:bg-green-900/30',
    darkText: 'dark:text-green-300',
  },
  [TicketStatus.Closed]: {
    bg: 'bg-neutral-100',
    text: 'text-neutral-600',
    border: 'border-neutral-200',
    dot: 'bg-neutral-400',
    darkBg: 'dark:bg-neutral-800',
    darkText: 'dark:text-neutral-400',
  },
  [TicketStatus.Reopened]: {
    bg: 'bg-rose-100',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
    darkBg: 'dark:bg-rose-900/30',
    darkText: 'dark:text-rose-300',
  },
};

export function statusToColor(status: TicketStatus): ColorConfig {
  return STATUS_COLOR_MAP[status] ?? STATUS_COLOR_MAP[TicketStatus.Open];
}

export function statusToLabel(status: TicketStatus): string {
  const labels: Record<TicketStatus, string> = {
    [TicketStatus.Open]: 'Open',
    [TicketStatus.Pending]: 'Pending',
    [TicketStatus.InProgress]: 'In Progress',
    [TicketStatus.OnHold]: 'On Hold',
    [TicketStatus.Resolved]: 'Resolved',
    [TicketStatus.Closed]: 'Closed',
    [TicketStatus.Reopened]: 'Reopened',
  };
  return labels[status] ?? status;
}

// ─── Priority mappings ────────────────────────────────────────────────────────

const PRIORITY_COLOR_MAP: Record<TicketPriority, ColorConfig> = {
  [TicketPriority.Low]: {
    bg: 'bg-blue-100',
    text: 'text-blue-700',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
    darkBg: 'dark:bg-blue-900/30',
    darkText: 'dark:text-blue-300',
  },
  [TicketPriority.Medium]: {
    bg: 'bg-amber-100',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    darkBg: 'dark:bg-amber-900/30',
    darkText: 'dark:text-amber-300',
  },
  [TicketPriority.High]: {
    bg: 'bg-orange-100',
    text: 'text-orange-700',
    border: 'border-orange-200',
    dot: 'bg-orange-500',
    darkBg: 'dark:bg-orange-900/30',
    darkText: 'dark:text-orange-300',
  },
  [TicketPriority.Urgent]: {
    bg: 'bg-red-100',
    text: 'text-red-700',
    border: 'border-red-200',
    dot: 'bg-red-500',
    darkBg: 'dark:bg-red-900/30',
    darkText: 'dark:text-red-300',
  },
  [TicketPriority.Critical]: {
    bg: 'bg-purple-100',
    text: 'text-purple-700',
    border: 'border-purple-200',
    dot: 'bg-purple-600',
    darkBg: 'dark:bg-purple-900/30',
    darkText: 'dark:text-purple-300',
  },
};

export function priorityToColor(priority: TicketPriority): ColorConfig {
  return PRIORITY_COLOR_MAP[priority] ?? PRIORITY_COLOR_MAP[TicketPriority.Medium];
}

export function priorityToLabel(priority: TicketPriority): string {
  const labels: Record<TicketPriority, string> = {
    [TicketPriority.Low]: 'Low',
    [TicketPriority.Medium]: 'Medium',
    [TicketPriority.High]: 'High',
    [TicketPriority.Urgent]: 'Urgent',
    [TicketPriority.Critical]: 'Critical',
  };
  return labels[priority] ?? priority;
}

export function priorityToIcon(priority: TicketPriority): string {
  const icons: Record<TicketPriority, string> = {
    [TicketPriority.Low]: '↓',
    [TicketPriority.Medium]: '→',
    [TicketPriority.High]: '↑',
    [TicketPriority.Urgent]: '⚠',
    [TicketPriority.Critical]: '🔴',
  };
  return icons[priority] ?? '→';
}

// ─── SLA threshold color ──────────────────────────────────────────────────────

export type SlaThreshold = 'safe' | 'warning' | 'critical' | 'breached';

export function slaPercentToThreshold(percentElapsed: number): SlaThreshold {
  if (percentElapsed < 0) {
    return 'breached';
  }
  if (percentElapsed >= 90) {
    return 'critical';
  }
  if (percentElapsed >= 70) {
    return 'warning';
  }
  return 'safe';
}

export const SLA_THRESHOLD_COLORS: Record<SlaThreshold, string> = {
  safe: '#22c55e',
  warning: '#f59e0b',
  critical: '#ef4444',
  breached: '#dc2626',
};

export function slaThresholdToTailwind(threshold: SlaThreshold): string {
  const map: Record<SlaThreshold, string> = {
    safe: 'text-green-600 dark:text-green-400',
    warning: 'text-amber-600 dark:text-amber-400',
    critical: 'text-red-600 dark:text-red-400',
    breached: 'text-red-700 dark:text-red-300 animate-pulse',
  };
  return map[threshold];
}
