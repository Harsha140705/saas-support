import React from 'react';

import { statusToColor, statusToLabel, priorityToColor, priorityToLabel } from '@support/utils';
import type { TicketStatus, TicketPriority } from '@support/types';

// ─── Generic Badge ────────────────────────────────────────────────────────────

export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  className?: string;
}

const BADGE_VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-primary-100 text-primary-700 border-primary-200 dark:bg-primary-900/30 dark:text-primary-300',
  success: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300',
  warning: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300',
  danger: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300',
  info: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300',
  neutral: 'bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400',
};

const BADGE_SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: 'px-1.5 py-0.5 text-2xs rounded-md',
  md: 'px-2 py-0.5 text-xs rounded-md',
  lg: 'px-2.5 py-1 text-sm rounded-lg',
};

export function Badge({
  label,
  variant = 'default',
  size = 'md',
  dot = false,
  className = '',
}: BadgeProps): React.ReactElement {
  return (
    <span
      className={[
        'inline-flex items-center gap-1 font-medium border',
        BADGE_VARIANT_CLASSES[variant],
        BADGE_SIZE_CLASSES[size],
        className,
      ].join(' ')}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={[
            'rounded-full flex-shrink-0',
            size === 'sm' ? 'w-1 h-1' : size === 'lg' ? 'w-2.5 h-2.5' : 'w-2 h-2',
            'bg-current',
          ].join(' ')}
        />
      )}
      {label}
    </span>
  );
}

// ─── StatusBadge ─────────────────────────────────────────────────────────────

export interface StatusBadgeProps {
  status: TicketStatus;
  size?: BadgeSize;
  className?: string;
}

export function StatusBadge({ status, size = 'md', className = '' }: StatusBadgeProps): React.ReactElement {
  const colors = statusToColor(status);
  const label = statusToLabel(status);

  return (
    <span
      role="status"
      aria-label={`Status: ${label}`}
      className={[
        'inline-flex items-center gap-1 font-medium border rounded-md',
        colors.bg,
        colors.text,
        colors.border,
        colors.darkBg,
        colors.darkText,
        BADGE_SIZE_CLASSES[size],
        className,
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={[
          'rounded-full flex-shrink-0',
          size === 'sm' ? 'w-1 h-1' : 'w-2 h-2',
          colors.dot,
        ].join(' ')}
      />
      {label}
    </span>
  );
}

// ─── PriorityBadge ────────────────────────────────────────────────────────────

export interface PriorityBadgeProps {
  priority: TicketPriority;
  size?: BadgeSize;
  className?: string;
}

export function PriorityBadge({ priority, size = 'md', className = '' }: PriorityBadgeProps): React.ReactElement {
  const colors = priorityToColor(priority);
  const label = priorityToLabel(priority);

  return (
    <span
      aria-label={`Priority: ${label}`}
      className={[
        'inline-flex items-center gap-1 font-medium border rounded-md',
        colors.bg,
        colors.text,
        colors.border,
        colors.darkBg,
        colors.darkText,
        BADGE_SIZE_CLASSES[size],
        className,
      ].join(' ')}
    >
      {label}
    </span>
  );
}
