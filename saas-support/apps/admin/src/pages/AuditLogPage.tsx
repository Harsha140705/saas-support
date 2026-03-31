import { useState } from 'react';
import { useListAuditQuery } from '../api/adminApi';
import { EmptyState, RiskBadge, Section, SkeletonRow } from '../components/shared';
import { formatRelative } from '@support/utils';
import { clsx } from 'clsx';

const RESOURCE_TYPES = ['ticket', 'user', 'team', 'sla_policy', 'webhook', 'comment', 'attachment'];
const RISK_LEVELS    = ['low', 'medium', 'high', 'critical'];

export default function AuditLogPage() {
  const [page, setPage]               = useState(1);
  const [resourceType, setResource]   = useState('');
  const [riskLevel, setRisk]          = useState('');

  const { data, isLoading } = useListAuditQuery({
    page,
    ...(resourceType ? { resource_type: resourceType } : {}),
    ...(riskLevel    ? { risk_level: riskLevel }       : {}),
  });
  const events     = data?.data ?? [];
  const pagination = data?.pagination;

  const ACTION_COLOR: Record<string, string> = {
    create: 'text-green-400', update: 'text-blue-400', delete: 'text-red-400',
    login: 'text-violet-400', logout: 'text-neutral-400', view: 'text-neutral-500',
  };

  function actionColor(action: string) {
    for (const [key, cls] of Object.entries(ACTION_COLOR)) {
      if (action.includes(key)) return cls;
    }
    return 'text-neutral-400';
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60 flex-shrink-0">
        <div>
          <h1 className="text-base font-bold text-neutral-100">Audit Log</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Immutable record of all admin actions</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-neutral-800/40 flex-shrink-0">
        <select value={resourceType} onChange={(e) => { setResource(e.target.value); setPage(1); }}
          className="field w-44 py-1.5 text-xs">
          <option value="">All resources</option>
          {RESOURCE_TYPES.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={riskLevel} onChange={(e) => { setRisk(e.target.value); setPage(1); }}
          className="field w-36 py-1.5 text-xs">
          <option value="">All risks</option>
          {RISK_LEVELS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        <Section>
          <table className="admin-table w-full">
            <thead>
              <tr><th>Time</th><th>Actor</th><th>Action</th><th>Resource</th><th>Risk</th><th>IP</th></tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={6} />)
                : events.map((e) => (
                <tr key={e.id}>
                  <td className="text-[11px] text-neutral-600 whitespace-nowrap">{formatRelative(e.created_at)}</td>
                  <td>
                    <p className="text-xs font-medium text-neutral-300">{e.actor_name}</p>
                    <p className="text-[11px] text-neutral-600">{e.actor_email}</p>
                  </td>
                  <td>
                    <span className={clsx('text-xs font-mono font-medium', actionColor(e.action))}>
                      {e.action}
                    </span>
                  </td>
                  <td>
                    <p className="text-xs text-neutral-400 capitalize">{e.resource_type}</p>
                    {e.resource_summary && <p className="text-[11px] text-neutral-600 truncate max-w-[200px]">{e.resource_summary}</p>}
                  </td>
                  <td><RiskBadge level={e.risk_level} /></td>
                  <td className="text-[11px] font-mono text-neutral-600">{e.ip_address ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!isLoading && events.length === 0 && (
            <EmptyState icon="📋" title="No audit events" message="Actions will appear here as they occur." />
          )}
        </Section>

        {/* Pagination */}
        {pagination && (pagination.total_pages ?? 1) > 1 && (
          <div className="flex items-center justify-between mt-4">
            <span className="text-xs text-neutral-500">Page {page} of {pagination.total_pages}</span>
            <div className="flex gap-1">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                className="px-3 py-1.5 rounded-xl border border-neutral-700/50 text-xs text-neutral-400 hover:border-neutral-600 disabled:opacity-40">← Prev</button>
              <button disabled={!pagination.has_next_page} onClick={() => setPage(p => p + 1)}
                className="px-3 py-1.5 rounded-xl border border-neutral-700/50 text-xs text-neutral-400 hover:border-neutral-600 disabled:opacity-40">Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
