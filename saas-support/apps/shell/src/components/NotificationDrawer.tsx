import { useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import type { AppDispatch, RootState } from '@support/store';
import { markLocalRead, markAllLocalRead } from '@support/store';
import { clsx } from 'clsx';
import { formatRelative } from '@support/utils';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function NotificationDrawer({ open, onClose }: Props) {
  const dispatch = useDispatch<AppDispatch>();
  const drawerRef = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount } = useSelector((s: RootState) => ({
    notifications: s.notifications.recentNotifications,
    unreadCount: s.notifications.unreadCount,
  }));

  // Close on backdrop click / Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const notifColor = (type: string) => {
    if (type.includes('breach')) return 'text-red-400 bg-red-500/10';
    if (type.includes('warning')) return 'text-amber-400 bg-amber-500/10';
    if (type.includes('assigned')) return 'text-blue-400 bg-blue-500/10';
    if (type.includes('csat')) return 'text-green-400 bg-green-500/10';
    return 'text-neutral-400 bg-neutral-700/30';
  };

  const notifIcon = (type: string) => {
    if (type.includes('breach') || type.includes('warning')) return '⚠️';
    if (type.includes('assigned')) return '👤';
    if (type.includes('comment')) return '💬';
    if (type.includes('resolved')) return '✅';
    if (type.includes('reopened')) return '🔄';
    return '🔔';
  };

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      )}

      {/* Drawer */}
      <div
        ref={drawerRef}
        className={clsx(
          'fixed top-0 right-0 h-full z-50 w-96 max-w-full bg-neutral-900 border-l border-neutral-800/60 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800/60">
          <div>
            <h3 className="font-semibold text-neutral-100">Notifications</h3>
            {unreadCount > 0 && (
              <p className="text-xs text-neutral-500">{unreadCount} unread</p>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                onClick={() => dispatch(markAllLocalRead())}
                className="text-xs text-primary-400 hover:text-primary-300 px-2 py-1 rounded-lg hover:bg-neutral-800 transition-all"
              >
                Mark all read
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-all"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Notification list */}
        <div className="flex-1 overflow-y-auto divide-y divide-neutral-800/50">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-neutral-600 gap-3">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
              </svg>
              <p className="text-sm">You're all caught up!</p>
            </div>
          ) : (
            notifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => !notif.isRead && dispatch(markLocalRead(notif.id))}
                className={clsx(
                  'flex gap-3 px-5 py-4 cursor-pointer transition-colors',
                  !notif.isRead ? 'bg-primary-500/5 hover:bg-primary-500/10' : 'hover:bg-neutral-800/40',
                )}
              >
                <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-base', notifColor(notif.type))}>
                  {notifIcon(notif.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={clsx('text-sm font-medium', notif.isRead ? 'text-neutral-400' : 'text-neutral-100')}>
                      {notif.title}
                    </p>
                    {!notif.isRead && (
                      <div className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2">{notif.message}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[10px] text-neutral-600">{formatRelative(notif.createdAt)}</span>
                    {notif.ticket_number && notif.ticket_id && (
                      <Link
                        to={`/tickets/${notif.ticket_id}`}
                        onClick={(e) => { e.stopPropagation(); onClose(); }}
                        className="text-[10px] text-primary-400 hover:text-primary-300 transition-colors"
                      >
                        #{notif.ticket_number}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-neutral-800/60 px-5 py-3">
          <Link
            to="/notifications"
            onClick={onClose}
            className="block text-center text-sm text-primary-400 hover:text-primary-300 transition-colors"
          >
            View all notifications →
          </Link>
        </div>
      </div>
    </>
  );
}
