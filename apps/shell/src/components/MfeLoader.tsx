import { Suspense, lazy, type ComponentType } from 'react';

interface Props {
  /**
   * Factory that dynamically imports a remote MFE module.
   * e.g. () => import('tickets/TicketsApp')
   */
  loader: () => Promise<{ default: ComponentType }>;
  fallback?: React.ReactNode;
}

const DefaultFallback = () => (
  <div className="flex items-center justify-center h-full min-h-64">
    <div className="flex flex-col items-center gap-4">
      <div className="w-10 h-10 rounded-2xl bg-primary-500/15 flex items-center justify-center">
        <svg className="animate-spin w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
      <p className="text-sm text-neutral-500">Loading…</p>
    </div>
  </div>
);

const ErrorFallback = ({ name }: { name: string }) => (
  <div className="flex items-center justify-center h-full min-h-64">
    <div className="text-center space-y-3 max-w-sm">
      <div className="text-4xl">⚠️</div>
      <h3 className="text-base font-semibold text-neutral-200">Failed to load {name}</h3>
      <p className="text-sm text-neutral-500">The module could not be loaded. Make sure the remote is running.</p>
      <button
        onClick={() => window.location.reload()}
        className="text-xs text-primary-400 hover:text-primary-300 transition-colors underline"
      >
        Reload page
      </button>
    </div>
  </div>
);

/**
 * MfeLoader wraps a lazily-loaded remote module with Suspense + error boundary.
 * Usage:
 *   <MfeLoader loader={() => import('tickets/TicketsApp')} />
 */
export function MfeLoader({ loader, fallback }: Props) {
  const RemoteComponent = lazy(loader);
  return (
    <Suspense fallback={fallback ?? <DefaultFallback />}>
      <RemoteComponent />
    </Suspense>
  );
}

/**
 * Pre-built MFE page components using MfeLoader.
 * These are used by AppRouter and return null on federation load failure
 * so the error boundary above them can catch it.
 */
export const TicketsMfe     = () => <MfeLoader loader={() => import('tickets/TicketsApp'     as string).catch(() => ({ default: () => <ErrorFallback name="Tickets" /> }))} />;
export const DashboardMfe   = () => <MfeLoader loader={() => import('dashboard/DashboardApp' as string).catch(() => ({ default: () => <ErrorFallback name="Dashboard" /> }))} />;
export const NotifMfe       = () => <MfeLoader loader={() => import('notifications/NotificationsApp' as string).catch(() => ({ default: () => <ErrorFallback name="Notifications" /> }))} />;
export const AnalyticsMfe   = () => <MfeLoader loader={() => import('analytics/AnalyticsApp' as string).catch(() => ({ default: () => <ErrorFallback name="Analytics" /> }))} />;
export const AdminMfe       = () => <MfeLoader loader={() => import('admin/AdminApp'         as string).catch(() => ({ default: () => <ErrorFallback name="Admin" /> }))} />;
export const CustomerPortalMfe = () => <MfeLoader loader={() => import('customerPortal/CustomerApp' as string).catch(() => ({ default: () => <ErrorFallback name="Customer Portal" /> }))} />;
