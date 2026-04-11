import { useState } from 'react';
import { useListAuditQuery } from '../api/adminApi';
import type { AuditEvent } from '../api/adminApi';
import { EmptyState, RiskBadge, Btn, PageHeader, Drawer } from '../components/shared';
import { formatRelative } from '@support/utils';
import { clsx } from 'clsx';
import { Download, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';

const RESOURCE_TYPES = ['ticket', 'user', 'team', 'sla_policy', 'webhook', 'comment', 'attachment'];
const RISK_LEVELS    = ['low', 'medium', 'high', 'critical'];

const ACTION_STYLE: Record<string, string> = {
  create: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  update: 'text-blue-700 bg-blue-50 border-blue-200',
  delete: 'text-red-700 bg-red-50 border-red-200',
  login:  'text-violet-700 bg-violet-50 border-violet-200',
  logout: 'text-slate-600 bg-slate-100 border-slate-200',
};
function actionStyle(action: string) {
  for (const [key, cls] of Object.entries(ACTION_STYLE)) {
    if (action.includes(key)) return cls;
  }
  return 'text-slate-600 bg-slate-100 border-slate-200';
}

// ── JSON Diff Viewer ──────────────────────────────────────────────────────────
function DiffViewer({ changes }: { changes: Record<string, unknown> }) {
  const entries = Object.entries(changes);
  if (entries.length === 0) return <p className="text-xs text-slate-400 italic">No field changes recorded</p>;

  return (
    <div className="space-y-2">
      {entries.map(([field, change]) => {
        const c = change as { before?: unknown; after?: unknown } | unknown;
        const isBefore = typeof c === 'object' && c !== null && ('before' in c || 'after' in c);
        const before = isBefore ? (c as any).before : undefined;
        const after  = isBefore ? (c as any).after  : c;

        return (
          <div key={field} className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100">
              <span className="text-[11px] font-bold text-slate-600 font-mono">{field}</span>
            </div>
            {isBefore && before !== undefined && (
              <div className="flex items-start gap-2 px-3 py-2 bg-red-50/40 border-b border-red-100">
                <span className="text-[10px] font-bold text-red-500 mt-0.5 flex-shrink-0">−</span>
                <span className="text-xs text-red-700 font-mono break-all">{JSON.stringify(before)}</span>
              </div>
            )}
            {after !== undefined && (
              <div className="flex items-start gap-2 px-3 py-2 bg-emerald-50/40">
                <span className="text-[10px] font-bold text-emerald-500 mt-0.5 flex-shrink-0">{isBefore ? '+' : '='}</span>
                <span className="text-xs text-emerald-700 font-mono break-all">{JSON.stringify(after)}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Event Detail Drawer ───────────────────────────────────────────────────────
function EventDetailDrawer({ event, onClose }: { event: AuditEvent; onClose: () => void }) {
  return (
    <Drawer title="Audit Event Detail" onClose={onClose} width="w-[480px]">
      <div className="space-y-5">
        {/* Meta */}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Actor', value: event.actor_name },
              { label: 'Email',  value: event.actor_email },
              { label: 'Action', value: event.action },
              { label: 'Resource', value: event.resource_type },
              { label: 'IP Address', value: event.ip_address ?? '—' },
              { label: 'Time', value: formatRelative(event.created_at) },
            ].map(({ label, value }) => (
              <div key={label} className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{label}</p>
                <p className="text-xs text-slate-700 font-medium mt-0.5 truncate" title={value}>{value}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={clsx('text-[11px] font-bold px-2.5 py-1 rounded-full border', actionStyle(event.action))}>
              {event.action}
            </span>
            <RiskBadge level={event.risk_level} />
          </div>
          {event.resource_summary && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Summary</p>
              <p className="text-xs text-slate-700">{event.resource_summary}</p>
            </div>
          )}
        </div>

        {/* Changes diff */}
        <div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-2">Field Changes</p>
          {event.changes && Object.keys(event.changes).length > 0
            ? <DiffViewer changes={event.changes} />
            : <p className="text-xs text-slate-400 italic py-2">No field-level changes recorded for this event.</p>}
        </div>

        {/* User agent */}
        {event.user_agent && (
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">User Agent</p>
            <p className="text-[11px] text-slate-400 font-mono break-all">{event.user_agent}</p>
          </div>
        )}
      </div>
    </Drawer>
  );
}

// ── Export utilities ──────────────────────────────────────────────────────────
function downloadCSV(events: AuditEvent[]) {
  const headers = ['Time', 'Actor', 'Email', 'Action', 'Resource', 'Risk', 'IP'];
  const rows = events.map(e => [
    new Date(e.created_at).toISOString(),
    `"${e.actor_name}"`, e.actor_email, e.action,
    e.resource_type, e.risk_level, e.ip_address ?? '',
  ]);
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url;
  a.download = `audit-log-${Date.now()}.csv`; a.click();
  URL.revokeObjectURL(url);
}

function downloadJSON(events: AuditEvent[]) {
  const blob = new Blob([JSON.stringify(events, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url;
  a.download = `audit-log-${Date.now()}.json`; a.click();
  URL.revokeObjectURL(url);
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AuditLogPage() {
  const [page, setPage]             = useState(1);
  const [resourceType, setResource] = useState('');
  const [riskLevel, setRisk]        = useState('');
  const [from, setFrom]             = useState('');
  const [to, setTo]                 = useState('');
  const [selected, setSelected]     = useState<AuditEvent | null>(null);

  const { data, isLoading } = useListAuditQuery({
    page,
    ...(resourceType ? { resource_type: resourceType } : {}),
    ...(riskLevel    ? { risk_level: riskLevel }       : {}),
    ...(from ? { from } : {}),
    ...(to   ? { to }   : {}),
  });
  const events     = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <PageHeader
        title="Audit Log"
        subtitle="Immutable record of all administrative actions"
        actions={
          <div className="flex gap-2">
            <Btn variant="secondary" size="sm" onClick={() => downloadCSV(events)}>
              <Download className="w-3 h-3" /> CSV
            </Btn>
            <Btn variant="secondary" size="sm" onClick={() => downloadJSON(events)}>
              <Download className="w-3 h-3" /> JSON
            </Btn>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex items-center gap-3 px-6 py-3 bg-white border-b border-slate-200 flex-shrink-0 flex-wrap">
        <select value={resourceType} onChange={e => { setResource(e.target.value); setPage(1); }}
          className="text-xs border border-slate-200 rounded-xl px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-primary-400 shadow-sm">
          <option value="">All resources</option>
          {RESOURCE_TYPES.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={riskLevel} onChange={e => { setRisk(e.target.value); setPage(1); }}
          className="text-xs border border-slate-200 rounded-xl px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-primary-400 shadow-sm">
          <option value="">All risks</option>
          {RISK_LEVELS.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
        </select>
        <div className="flex items-center gap-2 ml-auto">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <input type="date" value={from} onChange={e => { setFrom(e.target.value); setPage(1); }}
            className="text-xs border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-primary-400 shadow-sm" />
          <span className="text-xs text-slate-400">to</span>
          <input type="date" value={to} onChange={e => { setTo(e.target.value); setPage(1); }}
            className="text-xs border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-primary-400 shadow-sm" />
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="admin-card overflow-hidden">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Resource</th>
                <th>Risk</th>
                <th>IP</th>
                <th className="text-center">Detail</th>
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-slate-100 animate-pulse">
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-3/4" /></td>
                      ))}
                    </tr>
                  ))
                : events.length === 0
                ? (
                    <tr>
                      <td colSpan={7} className="py-0">
                        <EmptyState icon="📋" title="No audit events" message="Actions will appear here as they occur." />
                      </td>
                    </tr>
                  )
                : events.map(e => (
                    <tr key={e.id} className="cursor-pointer" onClick={() => setSelected(e)}>
                      <td className="text-[11px] text-slate-400 whitespace-nowrap">
                        {formatRelative(e.created_at)}
                      </td>
                      <td>
                        <p className="text-xs font-semibold text-slate-700">{e.actor_name}</p>
                        <p className="text-[11px] text-slate-400">{e.actor_email}</p>
                      </td>
                      <td>
                        <span className={clsx('text-[10px] font-bold px-2 py-0.5 rounded-full border', actionStyle(e.action))}>
                          {e.action}
                        </span>
                      </td>
                      <td>
                        <p className="text-xs text-slate-600 capitalize">{e.resource_type}</p>
                        {e.resource_summary && (
                          <p className="text-[11px] text-slate-400 truncate max-w-[160px]">{e.resource_summary}</p>
                        )}
                      </td>
                      <td><RiskBadge level={e.risk_level} /></td>
                      <td className="text-[11px] font-mono text-slate-400">{e.ip_address ?? '—'}</td>
                      <td className="text-center">
                        <button className="text-[11px] text-primary-600 hover:underline font-medium">View</button>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>

          {/* Pagination */}
          {pagination && (pagination.total_pages ?? 1) > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/60">
              <span className="text-xs text-slate-400">Page {page} of {pagination.total_pages}</span>
              <div className="flex gap-1">
                <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-100 disabled:opacity-40 transition-colors">
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button disabled={!pagination.has_next_page} onClick={() => setPage(p => p + 1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-100 disabled:opacity-40 transition-colors">
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detail drawer */}
      {selected && (
        <EventDetailDrawer event={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
