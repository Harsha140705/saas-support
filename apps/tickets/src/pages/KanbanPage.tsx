/**
 * Kanban board — drag tickets between status columns using @hello-pangea/dnd.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { clsx } from 'clsx';
import { useListTicketsQuery, useChangeStatusMutation } from '../api/ticketsApi';
import { StatusChip, PriorityBadge, SlaIndicator, Avatar, EmptyState } from '../components/shared';
import { TicketStatus } from '@support/types';
import type { Ticket } from '@support/types';
import { formatDistanceToNow } from '@support/utils';

interface Column {
  id: TicketStatus;
  label: string;
  color: string;
}

const COLUMNS: Column[] = [
  { id: TicketStatus.Open,       label: 'Open',        color: 'border-blue-500/40 bg-blue-500/5' },
  { id: TicketStatus.InProgress, label: 'In Progress',  color: 'border-violet-500/40 bg-violet-500/5' },
  { id: TicketStatus.OnHold,     label: 'On Hold',      color: 'border-neutral-600/50 bg-neutral-800/30' },
  { id: TicketStatus.Pending,    label: 'Pending',      color: 'border-amber-500/40 bg-amber-500/5' },
  { id: TicketStatus.Resolved,   label: 'Resolved',     color: 'border-green-500/40 bg-green-500/5' },
];

export default function KanbanPage() {
  const navigate = useNavigate();
  const [changeStatus] = useChangeStatusMutation();

  // Fetch all active tickets at once (no pagination for kanban)
  const { data, isLoading } = useListTicketsQuery({ page_size: 200 });
  const allTickets = data?.data ?? [];

  // Local optimistic state for drag-drop
  const [localStatuses, setLocalStatuses] = useState<Record<string, TicketStatus>>({});

  // Group tickets by (optimistic) status
  const ticketsByStatus: Record<TicketStatus, Ticket[]> = {} as Record<TicketStatus, Ticket[]>;
  COLUMNS.forEach((col) => { ticketsByStatus[col.id] = []; });
  allTickets.forEach((t) => {
    const status = localStatuses[t.id] ?? t.status;
    if (ticketsByStatus[status]) ticketsByStatus[status].push(t);
  });

  const onDragEnd = async (result: DropResult) => {
    const { draggableId, destination } = result;
    if (!destination) return;
    const newStatus = destination.droppableId as TicketStatus;
    const ticket = allTickets.find((t) => t.id === draggableId);
    if (!ticket || ticket.status === newStatus) return;

    // Optimistic update
    setLocalStatuses((prev) => ({ ...prev, [draggableId]: newStatus }));
    try {
      await changeStatus({ id: draggableId, status: newStatus });
    } catch {
      // Rollback on error
      setLocalStatuses((prev) => {
        const next = { ...prev };
        delete next[draggableId];
        return next;
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex gap-4 p-6 overflow-x-auto h-full">
        {COLUMNS.map((col) => (
          <div key={col.id} className={clsx('kanban-col border-t-2', col.color)}>
            <div className="px-4 py-3 border-b border-neutral-800/40">
              <div className="skeleton h-4 w-24 rounded" />
            </div>
            <div className="kanban-cards">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="skeleton h-24 rounded-xl" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full page-enter">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60 bg-neutral-900/40 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/tickets')} className="text-neutral-500 hover:text-neutral-300 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
            </svg>
          </button>
          <h1 className="text-lg font-bold text-neutral-100">Kanban Board</h1>
          <span className="text-xs text-neutral-500 bg-neutral-800 px-2 py-0.5 rounded-full">{allTickets.length} tickets</span>
        </div>
        <p className="text-xs text-neutral-600">Drag a card to change status</p>
      </div>

      {/* Board */}
      {allTickets.length === 0 ? (
        <EmptyState icon="🗂️" title="No tickets yet" message="Create your first ticket to see it here." />
      ) : (
        <div className="flex-1 overflow-x-auto p-6">
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="flex gap-4 h-full items-start">
              {COLUMNS.map((col) => {
                const colTickets = ticketsByStatus[col.id] ?? [];
                return (
                  <div key={col.id} className={clsx('kanban-col border-t-2', col.color)}>
                    {/* Column header */}
                    <div className="px-4 py-3 border-b border-neutral-800/40 flex items-center justify-between flex-shrink-0">
                      <div className="flex items-center gap-2">
                        <StatusChip status={col.id} />
                      </div>
                      <span className="text-xs text-neutral-500 bg-neutral-800 px-1.5 py-0.5 rounded-full">
                        {colTickets.length}
                      </span>
                    </div>

                    {/* Droppable area */}
                    <Droppable droppableId={col.id}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.droppableProps}
                          className={clsx(
                            'kanban-cards transition-colors',
                            snapshot.isDraggingOver && 'bg-primary-500/5',
                          )}
                        >
                          {colTickets.length === 0 && !snapshot.isDraggingOver && (
                            <div className="flex items-center justify-center h-20 rounded-xl border-2 border-dashed border-neutral-800/50 text-xs text-neutral-700">
                              Drop here
                            </div>
                          )}
                          {colTickets.map((ticket, index) => (
                            <Draggable key={ticket.id} draggableId={ticket.id} index={index}>
                              {(prov, snap) => (
                                <div
                                  ref={prov.innerRef}
                                  {...prov.draggableProps}
                                  {...prov.dragHandleProps}
                                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                                  className={clsx(
                                    'group p-3.5 rounded-xl border border-neutral-800/50 bg-neutral-900 hover:border-neutral-700/70 cursor-pointer transition-all select-none',
                                    snap.isDragging && 'shadow-2xl shadow-black/50 rotate-1 scale-[1.02] border-primary-500/30',
                                  )}
                                >
                                  {/* Priority + number */}
                                  <div className="flex items-center justify-between mb-2">
                                    <PriorityBadge priority={ticket.priority} />
                                    <span className="text-[10px] font-mono text-neutral-600">#{ticket.number}</span>
                                  </div>

                                  {/* Subject */}
                                  <p className="text-xs font-medium text-neutral-200 line-clamp-2 mb-2 group-hover:text-primary-300 transition-colors">
                                    {ticket.subject}
                                  </p>

                                  {/* SLA */}
                                  {ticket.sla && <SlaIndicator sla={ticket.sla} />}

                                  {/* Footer */}
                                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-neutral-800/40">
                                    <span className="text-[10px] text-neutral-600">
                                      {formatDistanceToNow(ticket.updatedAt)}
                                    </span>
                                    {ticket.assignee ? (
                                      <Avatar name={ticket.assignee.name} url={ticket.assignee.avatarUrl} size={5} />
                                    ) : (
                                      <div className="w-5 h-5 rounded-full border-2 border-dashed border-neutral-700" title="Unassigned" />
                                    )}
                                  </div>
                                </div>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  </div>
                );
              })}
            </div>
          </DragDropContext>
        </div>
      )}
    </div>
  );
}
