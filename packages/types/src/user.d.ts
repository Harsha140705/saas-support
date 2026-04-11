export declare enum UserRole {
    SuperAdmin = "super_admin",
    Admin = "admin",
    Supervisor = "supervisor",
    Agent = "agent",
    Customer = "customer"
}
export declare enum UserStatus {
    Active = "active",
    Inactive = "inactive",
    Invited = "invited",
    Suspended = "suspended"
}
export interface User {
    id: string;
    tenantId: string;
    email: string;
    name: string;
    role: UserRole;
    status: UserStatus;
    avatarUrl?: string;
    phone?: string;
    timezone: string;
    language: string;
    teamIds: string[];
    isOnline: boolean;
    lastSeenAt?: string;
    mfaEnabled: boolean;
    emailVerified: boolean;
    notificationPreferences: NotificationPreferences;
    metadata: Record<string, string>;
    createdAt: string;
    updatedAt: string;
}
export interface NotificationPreferences {
    email: EmailNotificationPrefs;
    inApp: InAppNotificationPrefs;
    digest: DigestPrefs;
}
export interface EmailNotificationPrefs {
    newTicketAssigned: boolean;
    ticketUpdated: boolean;
    commentAdded: boolean;
    slaWarning: boolean;
    slaBreach: boolean;
    mentionedInComment: boolean;
    dailyDigest: boolean;
    weeklyReport: boolean;
}
export interface InAppNotificationPrefs {
    newTicketAssigned: boolean;
    ticketUpdated: boolean;
    commentAdded: boolean;
    slaWarning: boolean;
    slaBreach: boolean;
    mentionedInComment: boolean;
}
export interface DigestPrefs {
    frequency: 'none' | 'daily' | 'weekly';
    dayOfWeek?: number;
    hour: number;
}
export interface UserSummary {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    avatarUrl?: string;
    isOnline: boolean;
}
export interface AuthUser extends User {
    accessToken: string;
    refreshToken: string;
    sessionExpiresAt: string;
}
//# sourceMappingURL=user.d.ts.map