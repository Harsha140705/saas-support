/// <reference types="vite/client" />

// Federation remote type declarations — TypeScript doesn't know about these
declare module 'tickets/TicketsApp' {
  import type { ComponentType } from 'react';
  const TicketsApp: ComponentType;
  export default TicketsApp;
}

declare module 'dashboard/DashboardApp' {
  import type { ComponentType } from 'react';
  const DashboardApp: ComponentType;
  export default DashboardApp;
}

declare module 'notifications/NotificationsApp' {
  import type { ComponentType } from 'react';
  const NotificationsApp: ComponentType;
  export default NotificationsApp;
}

declare module 'analytics/AnalyticsApp' {
  import type { ComponentType } from 'react';
  const AnalyticsApp: ComponentType;
  export default AnalyticsApp;
}

declare module 'admin/AdminApp' {
  import type { ComponentType } from 'react';
  const AdminApp: ComponentType;
  export default AdminApp;
}

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_WS_URL: string;
  readonly VITE_MFE_TICKETS_URL: string;
  readonly VITE_MFE_DASHBOARD_URL: string;
  readonly VITE_MFE_NOTIFICATIONS_URL: string;
  readonly VITE_MFE_ANALYTICS_URL: string;
  readonly VITE_MFE_ADMIN_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
