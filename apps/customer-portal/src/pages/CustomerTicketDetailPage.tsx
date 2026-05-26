import { Link, useParams } from 'react-router-dom';
import { useGetTicketQuery, useGetCommentsQuery } from '@support/store';
import { StatusChip, PriorityBadge } from '../components/shared';
import { formatDate } from '@support/utils';

export function CustomerTicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: ticketRes, isLoading } = useGetTicketQuery(id!);
  const { data: commentsRes } = useGetCommentsQuery(id!);

  const ticket = ticketRes?.data;
  const comments = (commentsRes?.data ?? []).filter((c) => !c.isInternal);

  if (isLoading) {
    return (
      <div className="flex-1 p-8 text-neutral-500 animate-pulse">Loading ticket…</div>
    );
  }

  if (!ticket) {
    return (
      <div className="flex-1 p-8 text-center text-neutral-500">
        <p>Ticket not found.</p>
        <Link to="/portal/tickets" className="text-primary-400 text-sm mt-2 inline-block">
          Back to my tickets
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col p-8 overflow-auto bg-neutral-950">
      <Link to="/portal/tickets" className="text-sm text-primary-400 hover:text-primary-300 mb-4 inline-block">
        ← Back to my tickets
      </Link>
      <div className="mb-6">
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <span className="text-xs font-mono text-neutral-500">#{ticket.number}</span>
          <StatusChip status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
        </div>
        <h1 className="text-2xl font-bold text-white">{ticket.subject}</h1>
        <p className="text-xs text-neutral-500 mt-1">Opened {formatDate(ticket.createdAt)}</p>
      </div>

      <div className="glass rounded-2xl p-6 mb-6 border border-neutral-800/80">
        <h2 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider mb-3">Description</h2>
        <div
          className="prose-dark text-sm text-neutral-300 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: ticket.description }}
        />
      </div>

      <h2 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider mb-3">
        Conversation ({comments.length})
      </h2>
      <div className="space-y-4">
        {comments.length === 0 ? (
          <p className="text-sm text-neutral-500">No replies yet. Our team will respond soon.</p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="rounded-2xl p-5 border border-neutral-800/80 bg-neutral-900/40">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-neutral-200">{comment.author.name}</p>
                <p className="text-xs text-neutral-500">{formatDate(comment.createdAt)}</p>
              </div>
              <div
                className="text-sm text-neutral-300"
                dangerouslySetInnerHTML={{ __html: comment.body }}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
