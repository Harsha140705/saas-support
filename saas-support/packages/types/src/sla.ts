import type { TicketPriority } from './ticket';

export interface SlaPolicy {
  id: string;
  tenantId: string;
  name: string;
  description?: string;
  isDefault: boolean;
  isActive: boolean;
  priority: TicketPriority;
  firstResponseHours: number;
  resolutionHours: number;
  useBusinessHours: boolean;
  escalationRules: EscalationRule[];
  conditions: SlaCondition[];
  createdAt: string;
  updatedAt: string;
}

export interface EscalationRule {
  id: string;
  triggerPercent: number; // 75 = 75% of SLA elapsed
  action: EscalationAction;
  notifyAgentIds: string[];
  notifySupervisorIds: string[];
  raisePriorityTo?: TicketPriority;
}

export enum EscalationAction {
  Notify = 'notify',
  RaisePriority = 'raise_priority',
  Reassign = 'reassign',
  NotifyAndRaise = 'notify_and_raise',
}

export interface SlaCondition {
  field: 'priority' | 'category' | 'channel' | 'tag';
  operator: 'equals' | 'in' | 'not_in';
  value: string | string[];
}

export interface SlaCreateInput {
  name: string;
  description?: string;
  priority: TicketPriority;
  firstResponseHours: number;
  resolutionHours: number;
  useBusinessHours: boolean;
  isDefault?: boolean;
  escalationRules?: EscalationRule[];
  conditions?: SlaCondition[];
}
