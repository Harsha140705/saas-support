import { parseISO, isValid, differenceInSeconds } from 'date-fns';

import { TicketStatus, TicketPriority } from '@support/types';
import type { Ticket } from '@support/types';

// ─── SLA helpers ──────────────────────────────────────────────────────────────

/**
 * Returns true if the ticket's resolution SLA has been breached
 * (current time is past the resolution due date).
 */
export function isOverdue(ticket: Ticket): boolean {
  if (!ticket.sla) {
    return false;
  }
  if (ticket.sla.isResolutionBreached) {
    return true;
  }
  const dueDate = parseISO(ticket.sla.resolutionDueAt);
  if (!isValid(dueDate)) {
    return false;
  }
  return new Date() > dueDate;
}

/**
 * Returns the percentage (0–100) of SLA time elapsed.
 * Returns -1 if SLA is breached or no SLA is present.
 */
export function getSlaPercent(ticket: Ticket): number {
  if (!ticket.sla || !ticket.createdAt) {
    return -1;
  }

  const createdAt = parseISO(ticket.createdAt);
  const dueAt = parseISO(ticket.sla.resolutionDueAt);

  if (!isValid(createdAt) || !isValid(dueAt)) {
    return -1;
  }

  const totalSeconds = differenceInSeconds(dueAt, createdAt);
  if (totalSeconds <= 0) {
    return 100;
  }

  const now = new Date();
  const elapsedSeconds = differenceInSeconds(now, createdAt);
  const pausedMs = ticket.sla.totalPausedMs ?? 0;
  const effectiveElapsed = Math.max(0, elapsedSeconds - pausedMs / 1000);

  const percent = (effectiveElapsed / totalSeconds) * 100;
  return Math.min(Math.round(percent), 100);
}

/**
 * Returns the seconds remaining until the resolution SLA is due.
 * Negative value means SLA is already breached.
 */
export function getSlaSecondsRemaining(ticket: Ticket): number {
  if (!ticket.sla) {
    return 0;
  }
  const dueAt = parseISO(ticket.sla.resolutionDueAt);
  if (!isValid(dueAt)) {
    return 0;
  }
  return differenceInSeconds(dueAt, new Date());
}

// ─── Status transition machine ────────────────────────────────────────────────

/**
 * Valid status transitions per business rules.
 * A ticket can only move to an allowed next state.
 */
const VALID_TRANSITIONS: Partial<Record<TicketStatus, TicketStatus[]>> = {
  [TicketStatus.Open]: [
    TicketStatus.InProgress,
    TicketStatus.Pending,
    TicketStatus.OnHold,
    TicketStatus.Resolved,
    TicketStatus.Closed,
  ],
  [TicketStatus.Pending]: [
    TicketStatus.Open,
    TicketStatus.InProgress,
    TicketStatus.OnHold,
    TicketStatus.Resolved,
    TicketStatus.Closed,
  ],
  [TicketStatus.InProgress]: [
    TicketStatus.Pending,
    TicketStatus.OnHold,
    TicketStatus.Resolved,
    TicketStatus.Closed,
  ],
  [TicketStatus.OnHold]: [
    TicketStatus.Open,
    TicketStatus.InProgress,
    TicketStatus.Pending,
    TicketStatus.Resolved,
  ],
  [TicketStatus.Resolved]: [TicketStatus.Closed, TicketStatus.Reopened],
  [TicketStatus.Closed]: [TicketStatus.Reopened],
  [TicketStatus.Reopened]: [
    TicketStatus.Open,
    TicketStatus.InProgress,
    TicketStatus.Pending,
  ],
};

/**
 * Returns true if transitioning from `from` to `to` is a valid business operation.
 */
export function canTransitionTo(from: TicketStatus, to: TicketStatus): boolean {
  const allowed = VALID_TRANSITIONS[from];
  return allowed ? allowed.includes(to) : false;
}

/**
 * Returns all valid next statuses for a given current status.
 */
export function getValidTransitions(from: TicketStatus): TicketStatus[] {
  return VALID_TRANSITIONS[from] ?? [];
}

// ─── Ticket classification helpers ───────────────────────────────────────────

/**
 * Returns true if a ticket is in an active (non-closed/non-resolved) state.
 */
export function isActiveTicket(ticket: Ticket): boolean {
  return ![TicketStatus.Closed, TicketStatus.Resolved].includes(ticket.status);
}

/**
 * Returns true if the ticket is awaiting agent response
 * (last activity was from the customer).
 */
export function isAwaitingAgent(ticket: Ticket): boolean {
  if (!ticket.lastCustomerActivityAt || !ticket.lastAgentActivityAt) {
    return (
      ticket.status === TicketStatus.Open ||
      ticket.status === TicketStatus.Reopened
    );
  }
  const customerActivity = parseISO(ticket.lastCustomerActivityAt);
  const agentActivity = parseISO(ticket.lastAgentActivityAt);
  return isValid(customerActivity) && isValid(agentActivity)
    ? customerActivity > agentActivity
    : false;
}

/**
 * Compute a simple ticket urgency score (0–100) for queue sorting.
 * Factors: priority weight + SLA elapsed + hours since creation
 */
export function getUrgencyScore(ticket: Ticket): number {
  const priorityWeight: Partial<Record<TicketPriority, number>> = {
    [TicketPriority.Low]: 10,
    [TicketPriority.Medium]: 25,
    [TicketPriority.High]: 50,
    [TicketPriority.Urgent]: 75,
    [TicketPriority.Critical]: 100,
  };

  const baseScore = priorityWeight[ticket.priority] ?? 25;
  const slaPercent = getSlaPercent(ticket);
  const slaScore = slaPercent > 0 ? slaPercent : 100;

  return Math.min(Math.round(baseScore * 0.4 + slaScore * 0.6), 100);
}
