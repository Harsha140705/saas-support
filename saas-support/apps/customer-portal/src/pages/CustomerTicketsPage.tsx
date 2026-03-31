import { useState } from 'react';
import { useGetTicketsQuery } from '@support/store';
import { useSelector } from 'react-redux';
import type { RootState } from '@support/store';
import { formatDistanceToNow } from '@support/utils';
import { Search, Plus } from 'lucide-react';
import { clsx } from 'clsx';
import { CreateTicketModal } from '../components/CreateTicketModal';

export function CustomerTicketsPage() {
  const tenantId = useSelector((state: RootState) => state.auth.tenantId);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data, isLoading } = useGetTicketsQuery(
    { tenantId: tenantId!, page, pageSize: 20 },
    { skip: !tenantId }
  );

  const tickets = data?.data || [];
  
  // Basic filtering for demo purposes since `search` isn't fully wired up in the query above
  const filteredTickets = tickets.filter(t => 
    search ? t.subject.toLowerCase().includes(search.toLowerCase()) : true
  );

  return (
    <div className="flex-1 flex flex-col p-8 overflow-hidden bg-neutral-950 font-sans text-neutral-200">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight mb-1">My Requests</h1>
          <p className="text-neutral-500 text-sm">View and manage your support tickets.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tickets..."
              className="pl-9 pr-4 py-2 bg-neutral-900 border border-neutral-800 rounded-lg text-sm focus:border-primary-500 outline-none w-64 transition-all focus:w-72 shadow-sm"
            />
          </div>
          <button 
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition shadow-sm shadow-primary-500/20"
          >
            <Plus className="w-4 h-4" />
            New Request
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-neutral-900/40 border border-neutral-800/80 rounded-xl shadow-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-neutral-800 text-xs font-semibold text-neutral-400 uppercase tracking-wider bg-neutral-900/60 sticky top-0">
              <th className="py-4 px-6">ID</th>
              <th className="py-4 px-6 w-1/3">Subject</th>
              <th className="py-4 px-6">Status</th>
              <th className="py-4 px-6">Priority</th>
              <th className="py-4 px-6">Created</th>
              <th className="py-4 px-6 text-right">Last Updated</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="p-12 text-center text-neutral-500 animate-pulse">
                  Loading your requests...
                </td>
              </tr>
            ) : filteredTickets.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-16 text-center text-neutral-500">
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-16 h-16 rounded-full bg-neutral-800/50 flex items-center justify-center mb-4 border border-neutral-700/50">
                      <Search className="w-8 h-8 text-neutral-500" />
                    </div>
                    <h3 className="text-neutral-300 font-medium text-lg mb-1">No requests found</h3>
                    <p className="text-neutral-500 text-sm max-w-sm">
                      {search ? "No tickets match your search criteria." : "You haven't submitted any support requests yet."}
                    </p>
                    {!search && (
                       <button onClick={() => setIsCreateOpen(true)} className="mt-6 text-primary-400 hover:text-primary-300 text-sm font-medium transition underline">
                         Create your first request
                       </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filteredTickets.map((t) => (
                <tr key={t.id} className="border-b border-neutral-800/60 hover:bg-neutral-800/30 transition group cursor-pointer">
                  <td className="py-4 px-6">
                    <span className="text-xs font-mono text-neutral-500 group-hover:text-primary-400 transition-colors">
                      {t.number ? `#${t.number}` : t.id.substring(0,6)}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <p className="font-medium text-sm text-neutral-200 group-hover:text-white transition-colors line-clamp-1">{t.subject}</p>
                  </td>
                  <td className="py-4 px-6">
                    <span className={clsx(
                      "px-2.5 py-1 text-xs font-semibold uppercase tracking-wider rounded-md border",
                      t.status === 'open' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 
                      t.status === 'in_progress' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 
                      t.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                      'bg-neutral-800 text-neutral-400 border-neutral-700'
                    )}>
                      {t.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={clsx(
                      "text-xs font-medium uppercase tracking-wider flex items-center gap-1.5",
                      t.priority === 'urgent' ? 'text-rose-400' :
                      t.priority === 'high' ? 'text-orange-400' :
                      t.priority === 'medium' ? 'text-blue-400' : 'text-neutral-400'
                    )}>
                      <div className={clsx(
                        "w-2 h-2 rounded-full",
                        t.priority === 'urgent' ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]' :
                        t.priority === 'high' ? 'bg-orange-500' :
                        t.priority === 'medium' ? 'bg-blue-500' : 'bg-neutral-500'
                      )} />
                      {t.priority}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-sm text-neutral-400">
                    {formatDistanceToNow(new Date(t.createdAt), { addSuffix: true })}
                  </td>
                  <td className="py-4 px-6 text-sm text-neutral-400 text-right">
                    {formatDistanceToNow(new Date(t.updatedAt), { addSuffix: true })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isCreateOpen && (
        <CreateTicketModal onClose={() => setIsCreateOpen(false)} />
      )}
    </div>
  );
}
