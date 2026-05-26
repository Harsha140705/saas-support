import { useParams, useNavigate, Link } from 'react-router-dom';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@support/store';
import { clsx } from 'clsx';
import {
  useGetTicketQuery,
  useGetCommentsQuery,
  useAddCommentMutation,
  useChangeStatusMutation,
  useDeleteTicketMutation,
  useGetPresignedUrlMutation,
  useConfirmAttachmentMutation,
  useGetTicketEventsQuery,
} from '@support/store';
import { StatusChip, PriorityBadge, SlaIndicator, Avatar, EmptyState } from '../components/shared';
import { RichTextEditor } from '../components/RichTextEditor';
import { formatDistanceToNow, formatDate } from '@support/utils';
import { TicketStatus } from '@support/types';

const TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  [TicketStatus.Open]:       [TicketStatus.InProgress, TicketStatus.OnHold, TicketStatus.Resolved, TicketStatus.Closed],
  [TicketStatus.Pending]:    [TicketStatus.InProgress, TicketStatus.OnHold, TicketStatus.Resolved, TicketStatus.Closed],
  [TicketStatus.InProgress]: [TicketStatus.OnHold, TicketStatus.Resolved, TicketStatus.Closed],
  [TicketStatus.OnHold]:     [TicketStatus.InProgress, TicketStatus.Resolved, TicketStatus.Closed],
  [TicketStatus.Resolved]:   [TicketStatus.Reopened, TicketStatus.Closed],
  [TicketStatus.Closed]:     [TicketStatus.Reopened],
  [TicketStatus.Reopened]:   [TicketStatus.InProgress, TicketStatus.OnHold, TicketStatus.Resolved, TicketStatus.Closed],
};

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useSelector((s: RootState) => s.auth.user);

  const [commentBody, setCommentBody] = useState('');
  const [isInternal, setIsInternal]   = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [statusNote, setStatusNote]   = useState('');
  const [activeTab, setActiveTab]     = useState<'conversation' | 'history'>('conversation');
  const [uploading, setUploading]     = useState(false);

  const { data: ticketRes, isLoading } = useGetTicketQuery(id!);
  const { data: commentsRes } = useGetCommentsQuery(id!);
  const { data: eventsRes } = useGetTicketEventsQuery(id!, { skip: activeTab !== 'history' });
  const [changeStatus]  = useChangeStatusMutation();
  const [addComment]    = useAddCommentMutation();
  const [deleteTicket]  = useDeleteTicketMutation();
  const [getPresignedUrl] = useGetPresignedUrlMutation();
  const [confirmAttachment] = useConfirmAttachmentMutation();

  const ticket   = ticketRes?.data;
  const comments = commentsRes?.data ?? [];
  const events = eventsRes?.data ?? [];

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col gap-4 p-6 page-enter">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="skeleton h-16 rounded-xl" />
        ))}
      </div>
    );
  }

  if (!ticket) {
    return (
      <EmptyState icon="🔍" title="Ticket not found"
        message="This ticket doesn't exist or you don't have access."
        action={<Link to="/tickets" className="text-sm text-primary-400 hover:underline">Back to tickets</Link>} />
    );
  }

  const transitions = TRANSITIONS[ticket.status] ?? [];

  const handleStatusChange = async (status: TicketStatus) => {
    await changeStatus({ id: ticket.id, status, note: statusNote || undefined });
    setStatusNote('');
  };

  const handleSubmitComment = async () => {
    if (!commentBody.trim()) return;
    setSubmitting(true);
    await addComment({ ticketId: ticket.id, body: { body: commentBody, is_internal: isInternal } });
    setCommentBody('');
    setIsInternal(false);
    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this ticket? This cannot be undone.')) return;
    await deleteTicket(ticket.id);
    navigate('/tickets');
  };

  const handleAttachment = async (file: File) => {
    setUploading(true);
    try {
      const presign = await getPresignedUrl({
        ticketId: ticket.id,
        filename: file.name,
        content_type: file.type || 'application/octet-stream',
      }).unwrap();
      const { upload_url, file_id } = presign.data;
      try {
        await fetch(upload_url, {
          method: 'PUT',
          body: file,
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
        });
      } catch {
        // Dev stub URLs may not accept uploads
      }
      await confirmAttachment({ ticketId: ticket.id, fileId: file_id }).unwrap();
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex h-full overflow-hidden page-enter">
      {/* ── Main panel ─────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start gap-4 px-6 py-4 border-b border-neutral-800/60 bg-neutral-900/40 flex-shrink-0">
          <button onClick={() => navigate(-1)}
            className="mt-0.5 text-neutral-500 hover:text-neutral-300 transition-colors flex-shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
            </svg>
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono text-neutral-500">#{ticket.number}</span>
              <StatusChip status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              {ticket.sla && <SlaIndicator sla={ticket.sla} />}
            </div>
            <h1 className="text-lg font-bold text-neutral-100 mt-1 break-words">{ticket.subject}</h1>
            <div className="flex items-center gap-4 mt-1 text-xs text-neutral-500">
              <span>By {ticket.reporter.name}</span>
              <span>·</span>
              <span>{formatDistanceToNow(ticket.createdAt)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Link to={`/tickets/${ticket.id}/edit`}
              className="px-3 py-1.5 rounded-xl border border-neutral-700/50 text-xs text-neutral-400 hover:text-neutral-200 hover:border-neutral-600 transition-all">
              Edit
            </Link>
            <button onClick={handleDelete}
              className="px-3 py-1.5 rounded-xl border border-red-500/20 text-xs text-red-400 hover:bg-red-500/10 transition-all">
              Delete
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-neutral-800/60 px-6 bg-neutral-900/20 flex-shrink-0">
          {(['conversation', 'history'] as const).map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={clsx('px-4 py-2.5 text-sm font-medium capitalize border-b-2 transition-all',
                activeTab === tab
                  ? 'border-primary-500 text-primary-300'
                  : 'border-transparent text-neutral-500 hover:text-neutral-300')}>
              {tab}
              {tab === 'conversation' && <span className="ml-1.5 text-xs text-neutral-600">({comments.length})</span>}
              {tab === 'history' && <span className="ml-1.5 text-xs text-neutral-600">({events.length})</span>}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {activeTab === 'history' && (
            events.length === 0 ? (
              <EmptyState icon="📋" title="No activity yet" message="Status changes and updates will appear here." />
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="glass rounded-xl p-4 flex gap-3">
                  <div className="w-2 h-2 rounded-full bg-primary-500 mt-2 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-neutral-200">
                      <span className="font-medium">{(ev.actor as { name?: string })?.name ?? 'System'}</span>
                      {' '}
                      <span className="text-neutral-400">{ev.type.replace(/_/g, ' ')}</span>
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">{formatDate(ev.created_at)}</p>
                  </div>
                </div>
              ))
            )
          )}

          {activeTab === 'conversation' && (
          <>
          {/* Original description */}
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Avatar name={ticket.reporter.name} size={7} />
              <div>
                <p className="text-sm font-medium text-neutral-200">{ticket.reporter.name}</p>
                <p className="text-xs text-neutral-500">{formatDate(ticket.createdAt)}</p>
              </div>
            </div>
            <div className="prose-dark text-sm text-neutral-300 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: ticket.description }} />
            {ticket.attachments && ticket.attachments.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-neutral-800/60">
                {ticket.attachments.map((att) => (
                  <a key={att.id} href={att.url} target="_blank" rel="noreferrer"
                    className="flex items-center gap-1.5 text-xs text-primary-400 hover:text-primary-300 bg-neutral-800/50 px-2.5 py-1.5 rounded-lg transition-colors">
                    📎 {att.filename}
                  </a>
                ))}
              </div>
            )}
            <div className="mt-4 pt-3 border-t border-neutral-800/60">
              <label className="inline-flex items-center gap-2 text-xs text-primary-400 hover:text-primary-300 cursor-pointer">
                <input
                  type="file"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleAttachment(file);
                    e.target.value = '';
                  }}
                />
                {uploading ? 'Uploading…' : '+ Attach file'}
              </label>
            </div>
          </div>

          {/* Comments */}
          {comments.map((comment) => (
            <div key={comment.id} className={clsx('rounded-2xl p-5', comment.isInternal ? 'bg-amber-500/5 border border-amber-500/15' : 'glass')}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Avatar name={comment.author.name} url={comment.author.avatarUrl} size={7} />
                  <div>
                    <p className="text-sm font-medium text-neutral-200">{comment.author.name}</p>
                    <p className="text-xs text-neutral-500">{formatDate(comment.createdAt)}</p>
                  </div>
                </div>
                {comment.isInternal && (
                  <span className="text-[10px] font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">Internal note</span>
                )}
              </div>
              <div className="text-sm text-neutral-300 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: comment.body }} />
            </div>
          ))}
          </>
          )}
        </div>

        {/* Reply box */}
        {activeTab === 'conversation' && (
        <div className="border-t border-neutral-800/60 p-6 bg-neutral-900/30 flex-shrink-0">
          <div className={clsx('rounded-2xl border overflow-hidden', isInternal ? 'border-amber-500/25 bg-amber-500/5' : 'border-neutral-700/50 bg-neutral-800/40')}>
            <div className="flex items-center gap-3 px-4 py-2 border-b border-neutral-800/40">
              <button onClick={() => setIsInternal(false)}
                className={clsx('text-xs px-2.5 py-1 rounded-lg transition-all', !isInternal ? 'bg-neutral-700 text-neutral-200' : 'text-neutral-500 hover:text-neutral-300')}>
                Reply to customer
              </button>
              {['agent', 'supervisor', 'admin', 'super_admin'].includes(user?.role ?? '') && (
                <button onClick={() => setIsInternal(true)}
                  className={clsx('text-xs px-2.5 py-1 rounded-lg transition-all', isInternal ? 'bg-amber-500/20 text-amber-300' : 'text-neutral-500 hover:text-neutral-300')}>
                  Internal note
                </button>
              )}
            </div>
            <div className="p-4">
              <RichTextEditor content={commentBody} onChange={setCommentBody} placeholder="Write a reply…" />
            </div>
            <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-neutral-800/30">
              <button onClick={handleSubmitComment} disabled={!commentBody.trim() || submitting}
                className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-400 text-white text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                {submitting ? 'Sending…' : isInternal ? 'Add Note' : 'Send Reply'}
              </button>
            </div>
          </div>
        </div>
        )}
      </div>

      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside className="w-72 flex-shrink-0 border-l border-neutral-800/60 bg-neutral-900/30 overflow-y-auto p-5 space-y-5">
        {/* Status transitions */}
        <div>
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Change Status</p>
          <div className="flex flex-wrap gap-1.5">
            {transitions.map((s) => (
              <button key={s} onClick={() => handleStatusChange(s)}
                className={clsx('text-xs px-2.5 py-1 rounded-full border capitalize transition-all', `chip-${s}`)}>
                {s.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Details */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Details</p>
          <DetailRow label="Priority"  value={<PriorityBadge priority={ticket.priority} />} />
          <DetailRow label="Category"  value={ticket.category ?? '—'} />
          <DetailRow label="Team"      value={ticket.teamName ?? 'Unassigned'} />
          {ticket.tags && ticket.tags.length > 0 && (
            <DetailRow label="Tags" value={
              <div className="flex flex-wrap gap-1">
                {ticket.tags.map((t) => (
                  <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-700/50 text-neutral-400">{t}</span>
                ))}
              </div>
            } />
          )}
        </div>

        {/* Requester */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Requester</p>
          <div className="flex items-center gap-2.5">
            <Avatar name={ticket.reporter.name} size={8} />
            <div>
              <p className="text-sm font-medium text-neutral-200">{ticket.reporter.name}</p>
              <p className="text-xs text-neutral-500">{ticket.reporter.email}</p>
            </div>
          </div>
        </div>

        {/* Assignee */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Assignee</p>
          {ticket.assignee ? (
            <div className="flex items-center gap-2.5">
              <Avatar name={ticket.assignee.name} url={ticket.assignee.avatarUrl} size={8} />
              <div>
                <p className="text-sm font-medium text-neutral-200">{ticket.assignee.name}</p>
                <p className="text-xs text-neutral-500 capitalize">{ticket.assignee.role}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-neutral-500 italic">Unassigned</p>
          )}
        </div>

        {/* SLA */}
        {ticket.sla && (
          <div>
            <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">SLA</p>
            <div className="space-y-1.5 text-xs">
              {ticket.sla.firstResponseDueAt && (
                <div className="flex justify-between">
                  <span className="text-neutral-500">First response</span>
                  <span className={ticket.sla.isFirstResponseBreached ? 'text-red-400' : 'text-neutral-300'}>
                    {formatDate(ticket.sla.firstResponseDueAt)}
                  </span>
                </div>
              )}
              {ticket.sla.resolutionDueAt && (
                <div className="flex justify-between">
                  <span className="text-neutral-500">Resolution</span>
                  <span className={ticket.sla.isResolutionBreached ? 'text-red-400' : 'text-neutral-300'}>
                    {formatDate(ticket.sla.resolutionDueAt)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        <DetailRow label="Created" value={formatDate(ticket.createdAt)} />
        <DetailRow label="Updated" value={formatDistanceToNow(ticket.updatedAt)} />
      </aside>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="text-xs text-neutral-500 flex-shrink-0">{label}</span>
      <span className="text-xs text-neutral-300 text-right">{value}</span>
    </div>
  );
}
