export interface Tenant {
    id: string;
    slug: string;
    name: string;
    plan: TenantPlan;
    isActive: boolean;
    customDomain?: string;
    logoUrl?: string;
    primaryColor?: string;
    supportEmail: string;
    settings: TenantSettings;
    createdAt: string;
    updatedAt: string;
}
export declare enum TenantPlan {
    Free = "free",
    Starter = "starter",
    Growth = "growth",
    Enterprise = "enterprise"
}
export interface TenantSettings {
    timezone: string;
    defaultLanguage: string;
    allowCustomerPortal: boolean;
    requireMfa: boolean;
    maxAgents: number;
    maxTicketsPerMonth: number;
    enableCsat: boolean;
    csatDelay: number;
    enableSla: boolean;
    categories: string[];
    businessHours: BusinessHoursConfig;
    emailNotifications: boolean;
    webhooksEnabled: boolean;
    autoCloseAfterDays: number;
    retentionDays: number;
}
export interface BusinessHoursConfig {
    enabled: boolean;
    timezone: string;
    schedule: WeeklySchedule;
    holidays: HolidayEntry[];
}
export interface WeeklySchedule {
    monday: DaySchedule;
    tuesday: DaySchedule;
    wednesday: DaySchedule;
    thursday: DaySchedule;
    friday: DaySchedule;
    saturday: DaySchedule;
    sunday: DaySchedule;
}
export interface DaySchedule {
    isOpen: boolean;
    start: string;
    end: string;
}
export interface HolidayEntry {
    date: string;
    name: string;
}
//# sourceMappingURL=tenant.d.ts.map