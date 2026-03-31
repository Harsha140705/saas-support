import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState, AppDispatch } from '@support/store';
import { clsx } from 'clsx';
import {
  useListNotificationsQuery,
  useMarkReadMutation,
  useMarkAllReadMutation,
  useDeleteNotificationMutation,
  type Notification,
} from '../api/notificationsApi';
import { formatDistanceToNow } from '@support/utils';

// ── Notification type meta ────────────────────────────────────────────────────
const TYPE_META: Record<string, { icon: string; label: string; colorClass: string }> = {
  ticket_assigned:         { icon: '👤', label: 'Assigned',      colorClass: 'bg-blue-500/15 text-blue-300 border-blue-500/25' },
  ticket_created:          { icon: '🎫', label: 'New Ticket',    colorClass: 'bg-primary-500/15 text-primary-300 border-primary-500/25' },
  ticket_status_changed:   { icon: '🔄', label: 'Status',        colorClass: 'bg-violet-500/15 text-violet-300 border-violet-500/25' },
  comment_added:           { icon: '💬', label: 'Comment',       colorClass: 'bg-neutral-700/30 text-neutral-400 border-neutral-700/40' },
  ticket_resolved:         { icon: '✅', label: 'Resolved',      colorClass: 'bg-green-500/15 text-green-300 border-green-500/25' },
  ticket_reopened:         { icon: '🔃', label: 'Reopened',      colorClass: 'bg-orange-500/15 text-orange-300 border-orange-500/25' },
  sla_warning:             { icon: '⚠️', label: 'SLA Warning',   colorClass: 'bg-amber-500/15 text-amber-300 border-amber-500/25' },
  sla_breach:              { icon: '🚨', label: 'SLA Breach',    colorClass: 'bg-red-500/15 text-red-300 border-red-500/25' },
  csat_received:           { icon: '⭐', label: 'CSAT',          colorClass: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/25' },
  mention:                 { icon: '🗣️', label: 'Mention',       colorClass: 'bg-teal-500/15 text-teal-300 border-teal-500/25' },
};

function getMeta(type: string) {
  return TYPE_META[type] ?? { icon: '🔔', label: 'Notification', colorClass: 'bg-neutral-700/30 text-neutral-400 border-neutral-700/40' };
}

// ── Filter types ──────────────────────────────────────────────────────────────
const FILTERS = [
  { key: '',                label: 'All' },
  { key: 'ticket_assigned', label: 'Assigned' },
  { key: 'sla_breach',      label: 'SLA Breach' },
  { key: 'sla_warning',     label: 'SLA Warning' },
  { key: 'comment_added',   label: 'Comments' },
  { key: 'ticket_resolved', label: 'Resolved' },
  { key: 'mention',         label: 'Mentions' },
] as const;

// ── Skeleton ─────────────────────────────────────────────────────────────────
function NotifSkeleton() {
  return (
    <div className="flex gap-3 px-5 py-4 border-b border-neutral-800/40 animate-pulse">
      <div className="w-9 h-9 rounded-xl bg-neutral-800 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-neutral-800 rounded w-3/4" />
        <div className="h-3 bg-neutral-800 rounded w-full" />
        <div className="h-3 bg-neutral-800 rounded w-1/3" />
      </div>
    </div>
  );
}

// ── Notification row ─────────────────────────────────────────────────────────
function NotifRow({ notif, onRead, onDelete }: {
  notif: Notification;
  onRead: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const meta = getMeta(notif.type);
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={clsx(
        'notif-item flex gap-3 px-5 py-4 border-b border-neutral-800/30 transition-colors group',
        notif.is_read ? 'hover:bg-neutral-800/20' : 'bg-primary-500/[0.04] hover:bg-primary-500/[0.08]',
      )}
    >
      {/* Icon */}
      <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0 border', meta.colorClass)}>
        {meta.icon}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 cursor-default" onClick={() => !notif.is_read && onRead(notif.id)}>
        <div className="flex items-center justify-between gap-2">
          <p className={clsx('text-sm font-medium truncate', notif.is_read ? 'text-neutral-400' : 'text-neutral-100')}>
            {notif.title}
          </p>
          {!notif.is_read && <div className="w-2 h-2 rounded-full bg-primary-500 badge-pulse flex-shrink-0" />}
        </div>
        <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2 leading-relaxed">{notif.message}</p>

        <div className="flex items-center gap-3 mt-1.5">
          <span className="text-[10px] text-neutral-600">{formatDistanceToNow(notif.created_at)}</span>
          <span className={clsx('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', meta.colorClass)}>
            {meta.label}
          </span>
          {notif.ticket_number && notif.ticket_id && (
            <Link
              to={`/tickets/${notif.ticket_id}`}
              className="text-[10px] text-primary-400 hover:text-primary-300 transition-colors"
            >
              #{notif.ticket_number}
            </Link>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className={clsx('flex flex-col gap-1 flex-shrink-0 transition-opacity', hovered ? 'opacity-100' : 'opacity-0')}>
        {!notif.is_read && (
          <button
            onClick={() => onRead(notif.id)}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-neutral-700/60 text-neutral-500 hover:text-green-400 transition-all"
            title="Mark as read"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
          </button>
        )}
        <button
          onClick={() => onDelete(notif.id)}
          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-neutral-700/60 text-neutral-500 hover:text-red-400 transition-all"
          title="Delete"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function NotificationsPage() {
  const [filter, setFilter]       = useState<string>('');
  const [readFilter, setRead]     = useState<'all' | 'unread' | 'read'>('all');
  const [page, setPage]           = useState(1);

  const [markRead]   = useMarkReadMutation();
  const [markAllRead] = useMarkAllReadMutation();
  const [deleteNotif] = useDeleteNotificationMutation();

  // Reset page on filter change
  useEffect(() => setPage(1), [filter, readFilter]);

  const queryParams = {
    page,
    ...(filter ? { type: filter } : {}),
    ...(readFilter === 'unread' ? { is_read: false } : readFilter === 'read' ? { is_read: true } : {}),
  };

  const { data, isLoading, isFetching } = useListNotificationsQuery(queryParams);
  const notifications = data?.data ?? [];
  const pagination    = data?.pagination;
  const unreadCount   = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60 bg-neutral-900/40 flex-shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-neutral-100">Notifications</h1>
          {unreadCount > 0 && (
            <span className="text-xs font-semibold bg-primary-500/20 text-primary-300 px-2 py-0.5 rounded-full">
              {unreadCount} new
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            onClick={() => markAllRead()}
            className="flex items-center gap-1.5 text-xs text-primary-400 hover:text-primary-300 px-3 py-1.5 rounded-xl hover:bg-neutral-800 transition-all"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
            Mark all read
          </button>
        )}
      </div>

      {/* ── Filter bar ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-neutral-800/40 bg-neutral-900/20 flex-shrink-0 overflow-x-auto">
        {/* Read/Unread toggle */}
        <div className="flex items-center bg-neutral-800/60 rounded-xl p-0.5 flex-shrink-0">
          {(['all', 'unread', 'read'] as const).map((v) => (
            <button key={v} onClick={() => setRead(v)}
              className={clsx('px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize',
                readFilter === v ? 'bg-neutral-700 text-neutral-100' : 'text-neutral-500 hover:text-neutral-300')}>
              {v}
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-neutral-700/50 flex-shrink-0" />

        {/* Type filters */}
        {FILTERS.map(({ key, label }) => (
          <button key={key || 'all'} onClick={() => setFilter(key)}
            className={clsx('px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex-shrink-0',
              filter === key
                ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                : 'text-neutral-500 hover:text-neutral-300 border border-transparent')}>
            {label}
          </button>
        ))}
      </div>

      {/* ── Content ────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <>
            {Array.from({ length: 8 }).map((_, i) => <NotifSkeleton key={i} />)}
          </>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-neutral-800/60 flex items-center justify-center text-3xl">
              🔔
            </div>
            <div>
              <p className="text-base font-semibold text-neutral-300">All caught up!</p>
              <p className="text-sm text-neutral-500 mt-1">
                {readFilter === 'unread' ? 'No unread notifications.' : 'No notifications match this filter.'}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Group by date */}
            <NotifGroups
              notifications={notifications}
              onRead={(id) => markRead(id)}
              onDelete={(id) => deleteNotif(id)}
            />

            {/* Pagination */}
            {pagination && pagination.total_pages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-neutral-800/40">
                <span className="text-xs text-neutral-500">
                  Page {pagination.page} of {pagination.total_pages} · {pagination.total_items} total
                </span>
                <div className="flex items-center gap-1">
                  <button disabled={!pagination.has_prev_page || isFetching}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3 py-1.5 rounded-xl border border-neutral-700/50 text-xs text-neutral-400 hover:border-neutral-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                    ← Prev
                  </button>
                  <button disabled={!pagination.has_next_page || isFetching}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1.5 rounded-xl border border-neutral-700/50 text-xs text-neutral-400 hover:border-neutral-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ── Group by day ──────────────────────────────────────────────────────────────
function NotifGroups({ notifications, onRead, onDelete }: {
  notifications: Notification[];
  onRead: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  // Group notifications by calendar day
  const groups = notifications.reduce<Record<string, Notification[]>>((acc, n) => {
    const day = new Date(n.created_at).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    (acc[day] ??= []).push(n);
    return acc;
  }, {});

  return (
    <>
      {Object.entries(groups).map(([day, items]) => (
        <div key={day}>
          <div className="px-5 py-2 bg-neutral-900/30 border-b border-neutral-800/30">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-600">{day}</span>
          </div>
          {items.map((n) => (
            <NotifRow key={n.id} notif={n} onRead={onRead} onDelete={onDelete} />
          ))}
        </div>
      ))}
    </>
  );
}
