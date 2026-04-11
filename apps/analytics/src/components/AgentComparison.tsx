import { useState } from 'react';
import { clsx } from 'clsx';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip,
} from 'recharts';
import { Card, exportCsv, ExportBtn } from '../components/shared';
import type { AgentPerf } from '../api/analyticsApi';

function fmtH(h: number) { return h < 1 ? `${Math.round(h * 60)}m` : `${h.toFixed(1)}h`; }
function pct(r: number)   { return `${Math.round(r * 100)}%`; }

const SORT_OPTIONS = [
  { key: 'resolved_tickets', label: 'Resolved' },
  { key: 'avg_csat_score', label: 'CSAT' },
  { key: 'sla_compliance_rate', label: 'SLA %' },
  { key: 'avg_first_response_hours', label: 'Response' },
] as const;

export function AgentComparison({ agents, loading }: { agents: AgentPerf[]; loading: boolean }) {
  const [selected, setSelected] = useState<AgentPerf | null>(null);
  const [sort, setSort] = useState<typeof SORT_OPTIONS[number]['key']>('resolved_tickets');

  const sorted = [...agents].sort((a, b) => {
    if (sort === 'avg_first_response_hours') return a[sort] - b[sort]; // lower = better
    return (b[sort] as number) - (a[sort] as number);
  });

  const radarData = selected ? [
    { metric: 'Resolved',     value: Math.min(selected.resolved_tickets / Math.max(...agents.map(a => a.resolved_tickets), 1) * 100, 100) },
    { metric: 'SLA %',        value: selected.sla_compliance_rate * 100 },
    { metric: 'CSAT',         value: (selected.avg_csat_score / 5) * 100 },
    { metric: 'Speed',        value: Math.max(0, 100 - (selected.avg_first_response_hours / 24) * 100) },
    { metric: 'MTR',          value: Math.max(0, 100 - (selected.avg_resolution_hours / 72) * 100) },
  ] : [];

  return (
    <Card
      title="Agent Comparison"
      subtitle="Click a row to see radar breakdown"
      actions={
        <div className="flex items-center gap-2">
          <ExportBtn onClick={() => exportCsv('agents.csv', sorted as unknown as Record<string, unknown>[])} />
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}
            className="text-xs bg-neutral-800 border border-neutral-700/50 rounded-lg px-2 py-1.5 text-neutral-400">
            {SORT_OPTIONS.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_260px] gap-5">
          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-neutral-800/60 text-neutral-500 text-left">
                  {['#','Agent','Resolved','Open','Response','SLA%','CSAT','Breached'].map(h => (
                    <th key={h} className="pb-2 pr-4 font-medium last:pr-0">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/40">
                {sorted.map((a, i) => (
                  <tr
                    key={a.agent_id}
                    onClick={() => setSelected(selected?.agent_id === a.agent_id ? null : a)}
                    className={clsx(
                      'cursor-pointer transition-colors',
                      selected?.agent_id === a.agent_id
                        ? 'bg-primary-500/10'
                        : 'hover:bg-neutral-800/20'
                    )}
                  >
                    <td className="py-2.5 pr-4 text-neutral-600 font-mono">{i + 1}</td>
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-2">
                        {a.agent_avatar
                          ? <img src={a.agent_avatar} className="w-6 h-6 rounded-full" alt="" />
                          : <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-500 to-violet-600 flex items-center justify-center text-[10px] font-bold">{a.agent_name.charAt(0)}</div>
                        }
                        <span className="text-neutral-300 font-medium">{a.agent_name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4 text-green-400 font-semibold">{a.resolved_tickets}</td>
                    <td className="py-2.5 pr-4 text-neutral-400">{a.open_tickets}</td>
                    <td className="py-2.5 pr-4 text-neutral-400">{fmtH(a.avg_first_response_hours)}</td>
                    <td className={clsx('py-2.5 pr-4 font-semibold', a.sla_compliance_rate >= 0.9 ? 'text-green-400' : a.sla_compliance_rate >= 0.7 ? 'text-amber-400' : 'text-red-400')}>
                      {pct(a.sla_compliance_rate)}
                    </td>
                    <td className={clsx('py-2.5 pr-4', a.avg_csat_score >= 4 ? 'text-yellow-400' : 'text-neutral-400')}>
                      {a.avg_csat_score > 0 ? `${a.avg_csat_score.toFixed(1)}★` : '—'}
                    </td>
                    <td className={clsx('py-2.5 font-medium', a.breached_tickets > 0 ? 'text-red-400' : 'text-neutral-600')}>
                      {a.breached_tickets}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Radar */}
          {selected ? (
            <div className="flex flex-col items-center">
              <p className="text-xs font-semibold text-neutral-300 mb-2">{selected.agent_name}</p>
              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#2a2a3e" />
                  <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: '#71717a' }} />
                  <Radar name="Score" dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} strokeWidth={2} />
                  <Tooltip formatter={(v) => [`${(v as number).toFixed(1)}`, 'Score']} />
                </RadarChart>
              </ResponsiveContainer>
              <p className="text-[10px] text-neutral-600 mt-1">Relative scores (0–100)</p>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-center text-neutral-700 text-xs">
              Click a row to<br />see radar chart
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
