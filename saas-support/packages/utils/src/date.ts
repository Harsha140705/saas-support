/**
 * @support/utils — date helpers
 * All dates are handled as ISO strings; output formatted for display.
 */

import {
  format,
  formatDistanceToNow,
  formatDistance,
  differenceInSeconds,
  differenceInMinutes,
  differenceInHours,
  differenceInDays,
  parseISO,
  isValid,
} from 'date-fns';

export { formatDistanceToNow, parseISO, isValid };

/**
 * Format an ISO date string to a human-readable relative time.
 * e.g. "3 minutes ago", "2 days ago"
 */
export function formatRelative(isoDate: string): string {
  const date = parseISO(isoDate);
  if (!isValid(date)) {
    return 'Unknown date';
  }
  return formatDistanceToNow(date, { addSuffix: true });
}

/**
 * Format an ISO date string to a full datetime.
 * e.g. "Mar 25, 2024 at 3:42 PM"
 */
export function formatDateTime(isoDate: string, formatStr = 'MMM d, yyyy \'at\' h:mm a'): string {
  const date = parseISO(isoDate);
  if (!isValid(date)) {
    return 'Invalid date';
  }
  return format(date, formatStr);
}

/**
 * Format an ISO date string to just a date.
 * e.g. "Mar 25, 2024"
 */
export function formatDate(isoDate: string, formatStr = 'MMM d, yyyy'): string {
  const date = parseISO(isoDate);
  if (!isValid(date)) {
    return 'Invalid date';
  }
  return format(date, formatStr);
}

/**
 * Format an ISO date string to just time.
 * e.g. "3:42 PM"
 */
export function formatTime(isoDate: string): string {
  const date = parseISO(isoDate);
  if (!isValid(date)) {
    return 'Invalid time';
  }
  return format(date, 'h:mm a');
}

/**
 * Format an SLA due date as a countdown string.
 * Returns positive when time remains, negative when breached.
 * e.g. "2h 30m remaining", "Breached 1h 15m ago"
 */
export function formatSlaCountdown(dueDateIso: string): {
  display: string;
  isBreached: boolean;
  isPastDue: boolean;
  secondsRemaining: number;
} {
  const dueDate = parseISO(dueDateIso);
  if (!isValid(dueDate)) {
    return { display: 'Invalid SLA', isBreached: false, isPastDue: false, secondsRemaining: 0 };
  }

  const now = new Date();
  const secondsRemaining = differenceInSeconds(dueDate, now);
  const isBreached = secondsRemaining < 0;
  const isPastDue = secondsRemaining < 3600; // < 1 hour = past-due warning

  if (isBreached) {
    const breachedAgo = formatDistance(dueDate, now);
    return {
      display: `Breached ${breachedAgo} ago`,
      isBreached: true,
      isPastDue: true,
      secondsRemaining,
    };
  }

  const absSeconds = Math.abs(secondsRemaining);
  const days = Math.floor(absSeconds / 86400);
  const hours = Math.floor((absSeconds % 86400) / 3600);
  const minutes = Math.floor((absSeconds % 3600) / 60);
  const seconds = absSeconds % 60;

  let display: string;
  if (days > 0) {
    display = `${days}d ${hours}h remaining`;
  } else if (hours > 0) {
    display = `${hours}h ${minutes}m remaining`;
  } else if (minutes > 0) {
    display = `${minutes}m ${seconds}s remaining`;
  } else {
    display = `${seconds}s remaining`;
  }

  return { display, isBreached, isPastDue, secondsRemaining };
}

/**
 * Format total seconds into a human-readable duration.
 * e.g. 3665 → "1h 1m 5s"
 */
export function formatDuration(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (days > 0) {
    parts.push(`${days}d`);
  }
  if (hours > 0) {
    parts.push(`${hours}h`);
  }
  if (minutes > 0) {
    parts.push(`${minutes}m`);
  }
  if (seconds > 0 || parts.length === 0) {
    parts.push(`${seconds}s`);
  }
  return parts.join(' ');
}

/**
 * Get a grouped label for a date relative to today.
 * Used to group ticket timeline events.
 */
export function getDateGroupLabel(isoDate: string): string {
  const date = parseISO(isoDate);
  if (!isValid(date)) {
    return 'Unknown';
  }
  const now = new Date();
  const daysDiff = differenceInDays(now, date);

  if (daysDiff === 0) {
    return 'Today';
  }
  if (daysDiff === 1) {
    return 'Yesterday';
  }
  if (daysDiff < 7) {
    return format(date, 'EEEE'); // "Monday", "Tuesday"…
  }
  return format(date, 'MMMM d, yyyy');
}

/**
 * Calculate how many hours have elapsed since a given ISO date.
 */
export function hoursSince(isoDate: string): number {
  const date = parseISO(isoDate);
  if (!isValid(date)) {
    return 0;
  }
  return differenceInHours(new Date(), date);
}

/**
 * Calculate how many minutes have elapsed since a given ISO date.
 */
export function minutesSince(isoDate: string): number {
  const date = parseISO(isoDate);
  if (!isValid(date)) {
    return 0;
  }
  return differenceInMinutes(new Date(), date);
}
