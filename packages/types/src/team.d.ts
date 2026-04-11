import type { UserSummary } from './user';
export interface Team {
    id: string;
    tenantId: string;
    name: string;
    description?: string;
    avatarUrl?: string;
    color?: string;
    members: TeamMember[];
    leadId?: string;
    lead?: UserSummary;
    isActive: boolean;
    autoAssign: boolean;
    roundRobinIndex: number;
    ticketCount: number;
    openTicketCount: number;
    createdAt: string;
    updatedAt: string;
}
export interface TeamMember {
    userId: string;
    user: UserSummary;
    role: 'lead' | 'member';
    joinedAt: string;
}
export interface TeamCreateInput {
    name: string;
    description?: string;
    color?: string;
    memberIds?: string[];
    leadId?: string;
    autoAssign?: boolean;
}
export interface TeamUpdateInput {
    name?: string;
    description?: string;
    color?: string;
    leadId?: string;
    autoAssign?: boolean;
    isActive?: boolean;
}
//# sourceMappingURL=team.d.ts.map