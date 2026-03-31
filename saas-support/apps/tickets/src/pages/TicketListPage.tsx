import { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '@support/store';
import type { TicketStatus, TicketPriority } from '@support/types';
import { clsx } from 'clsx';
import {
  useListTicketsQuery,
  useBulkActionMutation,
} from '../api/ticketsApi';
import { StatusChip, PriorityBadge, SlaIndicator, TicketRowSkeleton, EmptyState, Avatar } from '../components/shared';
import { useDebounce } from '@support/hooks';
import { formatDistanceToNow } from '@support/utils';

const STATUSES: TicketStatus[] = ['open', 'pending', 'in_progress', 'on_hold', 'resolved', 'closed', 'reopened'];
const PRIORITIES: TicketPriority[] = ['critical', 'high', 'medium', 'low', 'none'];

const statusGroups = [
  { label: 'Active',   values: ['open', 'in_progress', 'pending', 'reopened'] as TicketStatus[] },
  { label: 'Waiting',  values: ['on_hold'] as TicketStatus[] },
  { label: 'Done',     values: ['resolved', 'closed'] as TicketStatus[] },
];

export default function TicketListPage() {
  const navigate = useNavigate();
  const user = useSelector((s: RootState) => s.auth.user);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TicketStatus | ''>('');
  const [priority, setPriority] = useState<TicketPriority | ''>('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [view, setView] = useState<'list' | 'table'>('list');

  const debouncedSearch = useDebounce(search, 350);
  const [bulkAction] = useBulkActionMutation();

  const { data, isLoading, isFetching } = useListTicketsQuery({
    page,
    page_size: 25,
    q: debouncedSearch || undefined,
    status: status || undefined,
    priority: priority || undefined,
  });

  const tickets = data?.data ?? [];
  const pagination = data?.pagination;

  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const toggleAll = () => {
    if (selected.size === tickets.length) setSelected(new Set());
    else setSelected(new Set(tickets.map((t) => t.id)));
  };

  const doBulkAction = async (action: string, value?: unknown) => {
    if (!selected.size) return;
    await bulkAction({ ids: [...selected], action, value });
    setSelected(new Set());
  };

  return (
    <div className="flex flex-col h-full page-enter">
      {/* ── Top bar ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60 bg-neutral-900/50 flex-shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-neutral-100">Tickets</h1>
          {pagination && (
            <span className="text-xs text-neutral-500 bg-neutral-800 px-2 py-0.5 rounded-full">
              {pagination.total_items}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center bg-neutral-800/60 rounded-xl p-0.5 gap-0.5">
            {(['list', 'table'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)}
                className={clsx('px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                  view === v ? 'bg-neutral-700 text-neutral-100' : 'text-neutral-500 hover:text-neutral-300')}>
                {v === 'list' ? '≡ List' : '⊞ Table'}
              </button>
            ))}
          </div>

          {/* Kanban */}
          <button onClick={() => navigate('/tickets/kanban')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-700/60 text-xs text-neutral-400 hover:text-neutral-200 hover:border-neutral-600 transition-all">
            <span>⬛</span> Board
          </button>

          {/* New ticket */}
          <Link to="/tickets/new"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 text-white text-sm font-semibold hover:from-primary-400 hover:to-primary-500 transition-all shadow-lg shadow-primary-500/20">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            New Ticket
          </Link>
        </div>
      </div>

      {/* ── Filters bar ────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-neutral-800/40 bg-neutral-900/30 flex-shrink-0">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 15.803 7.5 7.5 0 0 0 15.803 15.803Z" />
          </svg>
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search tickets…"
            className="w-full pl-9 pr-4 py-2 bg-neutral-800/60 border border-neutral-700/50 rounded-xl text-sm text-neutral-200 placeholder-neutral-600 focus:outline-none focus:ring-1 focus:ring-primary-500/50 transition-all"
          />
        </div>

        {/* Status filter */}
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value as TicketStatus | ''); setPage(1); }}
          className="bg-neutral-800/60 border border-neutral-700/50 rounded-xl px-3 py-2 text-sm text-neutral-300 focus:outline-none focus:ring-1 focus:ring-primary-500/50"
        >
          <option value="">All Status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>

        {/* Priority filter */}
        <select
          value={priority}
          onChange={(e) => { setPriority(e.target.value as TicketPriority | ''); setPage(1); }}
          className="bg-neutral-800/60 border border-neutral-700/50 rounded-xl px-3 py-2 text-sm text-neutral-300 focus:outline-none focus:ring-1 focus:ring-primary-500/50"
        >
          <option value="">All Priority</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>

        {/* Clear filters */}
        {(status || priority || search) && (
          <button onClick={() => { setStatus(''); setPriority(''); setSearch(''); setPage(1); }}
            className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors">Clear</button>
        )}
      </div>

      {/* ── Bulk action bar ─────────────────────────────────────────────────── */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 px-6 py-2.5 bg-primary-500/10 border-b border-primary-500/20 flex-shrink-0">
          <span className="text-sm font-medium text-primary-300">{selected.size} selected</span>
          <div className="flex items-center gap-2">
            {(['resolved', 'closed'] as TicketStatus[]).map((s) => (
              <button key={s} onClick={() => doBulkAction('status', s)}
                className="text-xs px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors capitalize">
                Mark {s}
              </button>
            ))}
            <button onClick={() => doBulkAction('delete')}
              className="text-xs px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 transition-colors">
              Delete
            </button>
          </div>
          <button onClick={() => setSelected(new Set())} className="ml-auto text-xs text-neutral-500 hover:text-neutral-300">Deselect all</button>
        </div>
      )}

      {/* ── Content ─────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <div>{Array.from({ length: 8 }).map((_, i) => <TicketRowSkeleton key={i} />)}</div>
        ) : tickets.length === 0 ? (
          <EmptyState
            icon="🎫"
            title="No tickets found"
            message={search || status || priority ? 'Try adjusting your filters.' : 'Create your first support ticket to get started.'}
            action={
              <Link to="/tickets/new" className="px-4 py-2 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-400 transition-colors">
                Create Ticket
              </Link>
            }
          />
        ) : (
          <div>
            {/* ── Table header ── */}
            <div className="flex items-center gap-4 px-6 py-2.5 border-b border-neutral-800/40 text-xs text-neutral-500 font-medium uppercase tracking-wide bg-neutral-900/20">
              <input type="checkbox" checked={selected.size > 0 && selected.size === tickets.length}
                onChange={toggleAll}
                className="w-4 h-4 rounded border-neutral-600 bg-neutral-800 accent-primary-500" />
              <span className="w-12">#</span>
              <span className="flex-1">Subject</span>
              <span className="w-28">Status</span>
              <span className="w-24">Priority</span>
              <span className="w-28">Assignee</span>
              <span className="w-28">Updated</span>
            </div>

            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                className={clsx(
                  'flex items-center gap-4 px-6 py-3.5 border-b border-neutral-800/30 hover:bg-neutral-800/30 transition-colors group cursor-pointer',
                  selected.has(ticket.id) && 'bg-primary-500/5',
                )}
                onClick={() => navigate(`/tickets/${ticket.id}`)}
              >
                <input type="checkbox" checked={selected.has(ticket.id)}
                  onChange={() => toggleSelect(ticket.id)}
                  onClick={(e) => e.stopPropagation()}
                  className="w-4 h-4 rounded border-neutral-600 bg-neutral-800 accent-primary-500" />

                {/* Number */}
                <span className="w-12 text-xs text-neutral-500 font-mono">#{ticket.number}</span>

                {/* Subject + tags + SLA */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-neutral-100 truncate group-hover:text-primary-300 transition-colors">
                      {ticket.subject}
                    </span>
                    {ticket.tags?.slice(0, 2).map((tag) => (
                      <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-700/50 text-neutral-400">{tag}</span>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    {ticket.requester_name && (
                      <span className="text-xs text-neutral-500 truncate">{ticket.requester_name}</span>
                    )}
                    {ticket.sla && <SlaIndicator sla={ticket.sla} />}
                  </div>
                </div>

                {/* Status */}
                <div className="w-28 flex-shrink-0">
                  <StatusChip status={ticket.status} />
                </div>

                {/* Priority */}
                <div className="w-24 flex-shrink-0">
                  <PriorityBadge priority={ticket.priority} />
                </div>

                {/* Assignee */}
                <div className="w-28 flex-shrink-0 flex items-center gap-2">
                  {ticket.assignee ? (
                    <>
                      <Avatar name={ticket.assignee.name} url={ticket.assignee.avatar_url} size={6} />
                      <span className="text-xs text-neutral-400 truncate">{ticket.assignee.name.split(' ')[0]}</span>
                    </>
                  ) : (
                    <span className="text-xs text-neutral-600 italic">Unassigned</span>
                  )}
                </div>

                {/* Updated */}
                <span className="w-28 flex-shrink-0 text-xs text-neutral-500">
                  {formatDistanceToNow(ticket.updated_at)}
                </span>
              </div>
            ))}

            {/* ── Pagination ── */}
            {pagination && pagination.total_pages > 1 && (
              <div className="flex items-center justify-between px-6 py-4">
                <span className="text-xs text-neutral-500">
                  Page {pagination.page} of {pagination.total_pages} ({pagination.total_items} tickets)
                </span>
                <div className="flex items-center gap-1">
                  <button disabled={!pagination.has_prev_page || isFetching}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3 py-1.5 rounded-xl border border-neutral-700/50 text-xs text-neutral-400 hover:border-neutral-600 hover:text-neutral-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                    ← Prev
                  </button>
                  <button disabled={!pagination.has_next_page || isFetching}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1.5 rounded-xl border border-neutral-700/50 text-xs text-neutral-400 hover:border-neutral-600 hover:text-neutral-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
