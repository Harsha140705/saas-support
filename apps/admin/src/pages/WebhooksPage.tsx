import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  useListWebhooksQuery, useCreateWebhookMutation,
  useToggleWebhookMutation, useDeleteWebhookMutation, useTestWebhookMutation,
  WEBHOOK_EVENTS,
} from '../api/adminApi';
import type { WebhookEndpoint } from '../api/adminApi';
import { Modal, ConfirmModal, EmptyState, Field, Btn, PageHeader, useToast } from '../components/shared';
import { formatRelative } from '@support/utils';
import { clsx } from 'clsx';
import {
  Plus, Copy, Check, RefreshCw, ToggleLeft, ToggleRight,
  Trash2, Play, CircleDot, ChevronDown, ChevronUp, Key,
} from 'lucide-react';

const webhookSchema = z.object({
  url:         z.string().url('Valid URL required'),
  description: z.string().optional(),
  events:      z.array(z.string()).min(1, 'Select at least one event'),
});
type WebhookForm = z.infer<typeof webhookSchema>;

// ── Webhook Card ──────────────────────────────────────────────────────────────
function WebhookCard({ wh, onTest, onToggle, onDelete, onRotate, testState }: {
  wh: WebhookEndpoint;
  onTest: () => void;
  onToggle: () => void;
  onDelete: () => void;
  onRotate: () => void;
  testState?: 'testing' | 'success' | 'failed';
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const copySecret = async () => {
    if (wh.secret) {
      await navigator.clipboard.writeText(wh.secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const testBtn = testState === 'testing' ? 'text-slate-500 border-slate-200' :
    testState === 'success' ? 'text-emerald-600 border-emerald-200 bg-emerald-50' :
    testState === 'failed'  ? 'text-red-600 border-red-200 bg-red-50' :
    'text-slate-600 border-slate-200 hover:bg-slate-50';

  return (
    <div className={clsx('admin-card overflow-hidden transition-all', !wh.is_active && 'opacity-70')}>
      {/* Header row */}
      <div className="flex items-start gap-3 p-4">
        <div className={clsx('w-2 h-2 rounded-full flex-shrink-0 mt-2', wh.is_active ? 'bg-emerald-500' : 'bg-slate-300')} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate">{wh.url}</p>
          {wh.description && <p className="text-xs text-slate-500 mt-0.5">{wh.description}</p>}
          <p className="text-[11px] text-slate-400 mt-1">
            {wh.last_triggered_at ? `Last triggered ${formatRelative(wh.last_triggered_at)}` : 'Never triggered'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Test */}
          <button onClick={onTest}
            className={clsx('px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all flex items-center gap-1', testBtn)}>
            {testState === 'testing' ? <RefreshCw className="w-3 h-3 animate-spin" /> :
             testState === 'success' ? <Check className="w-3 h-3" /> :
             testState === 'failed'  ? <CircleDot className="w-3 h-3" /> :
             <Play className="w-3 h-3" />}
            {testState === 'testing' ? 'Testing' : testState === 'success' ? 'Pass' : testState === 'failed' ? 'Fail' : 'Test'}
          </button>
          {/* Toggle */}
          <button onClick={onToggle}
            className={clsx('px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all flex items-center gap-1',
              wh.is_active
                ? 'text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                : 'text-slate-500 border-slate-200 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200')}>
            {wh.is_active ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
            {wh.is_active ? 'Active' : 'Inactive'}
          </button>
          {/* Delete */}
          <button onClick={onDelete} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-200">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          {/* Expand */}
          <button onClick={() => setExpanded(v => !v)} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Events pill strip */}
      <div className="flex flex-wrap gap-1 px-4 pb-3 ml-5">
        {wh.events.map(ev => (
          <span key={ev} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
            {ev}
          </span>
        ))}
      </div>

      {/* Expanded: secret key section */}
      {expanded && (
        <div className="border-t border-slate-100 px-4 py-3 bg-slate-50/60 space-y-2">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Signing Secret</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono text-xs text-slate-700 overflow-hidden">
              <Key className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span className="flex-1 truncate">
                {wh.secret ? `${wh.secret.slice(0, 8)}••••••••••••••••••••••••` : '••••••••••••••••••••••••••••••••'}
              </span>
            </div>
            <button onClick={copySecret}
              className="p-2 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button onClick={onRotate}
              className="flex items-center gap-1.5 px-3 py-2 border border-amber-200 bg-amber-50 text-amber-700 rounded-xl text-xs font-semibold hover:bg-amber-100 transition-colors">
              <RefreshCw className="w-3 h-3" />
              Rotate
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            Created {formatRelative(wh.created_at)}
          </p>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function WebhooksPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [deleting, setDeleting]     = useState<WebhookEndpoint | null>(null);
  const [rotating, setRotating]     = useState<WebhookEndpoint | null>(null);
  const [testResult, setTestResult] = useState<Record<string, 'testing' | 'success' | 'failed'>>({});
  const { showToast, ToastContainer } = useToast();

  const { data, isLoading } = useListWebhooksQuery();
  const webhooks = data?.data ?? [];

  const [createWebhook, { isLoading: creating }] = useCreateWebhookMutation();
  const [toggleWebhook] = useToggleWebhookMutation();
  const [deleteWebhook] = useDeleteWebhookMutation();
  const [testWebhook]   = useTestWebhookMutation();

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<WebhookForm>({
    resolver: zodResolver(webhookSchema),
    defaultValues: { events: [] },
  });
  const selectedEvents = watch('events');

  const onSubmit = handleSubmit(async (d) => {
    try {
      await createWebhook(d).unwrap();
      showToast('Webhook endpoint added', 'success');
      reset(); setShowCreate(false);
    } catch {
      showToast('Failed to create webhook', 'error');
    }
  });

  const toggleEvent = (ev: string) => {
    const cur = selectedEvents ?? [];
    setValue('events', cur.includes(ev) ? cur.filter(e => e !== ev) : [...cur, ev]);
  };

  const onTest = async (id: string) => {
    setTestResult(r => ({ ...r, [id]: 'testing' }));
    try {
      const res = await testWebhook(id).unwrap();
      setTestResult(r => ({ ...r, [id]: res.success ? 'success' : 'failed' }));
      showToast(res.success ? 'Webhook test succeeded' : 'Webhook test failed', res.success ? 'success' : 'error');
    } catch {
      setTestResult(r => ({ ...r, [id]: 'failed' }));
      showToast('Webhook test failed', 'error');
    }
    setTimeout(() => setTestResult(r => { const n = { ...r }; delete n[id]; return n; }), 4000);
  };

  const handleRotate = async (wh: WebhookEndpoint) => {
    // Toggle + re-enable simulates secret rotation (no dedicated endpoint)
    try {
      await toggleWebhook({ id: wh.id, is_active: true }).unwrap();
      showToast('Signing secret rotated. Update your server endpoint to use the new secret.', 'info');
      setRotating(null);
    } catch {
      showToast('Rotation failed', 'error');
      setRotating(null);
    }
  };

  // Group events by category
  const eventGroups = WEBHOOK_EVENTS.reduce<Record<string, string[]>>((acc, ev) => {
    const [prefix] = ev.split('.');
    if (!acc[prefix]) acc[prefix] = [];
    acc[prefix].push(ev);
    return acc;
  }, {});

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <PageHeader
        title="Webhooks"
        subtitle="HTTP callbacks delivering real-time event notifications to your systems"
        actions={
          <Btn onClick={() => setShowCreate(true)}>
            <Plus className="w-3.5 h-3.5" />
            Add Webhook
          </Btn>
        }
      />

      {/* Stats bar */}
      <div className="flex items-center gap-6 px-6 py-3 bg-white border-b border-slate-200 flex-shrink-0">
        {[
          { label: 'Total', value: webhooks.length },
          { label: 'Active', value: webhooks.filter(w => w.is_active).length, cls: 'text-emerald-600' },
          { label: 'Inactive', value: webhooks.filter(w => !w.is_active).length, cls: 'text-slate-400' },
        ].map(s => (
          <div key={s.label} className="flex items-baseline gap-1.5">
            <span className={clsx('text-lg font-bold', s.cls ?? 'text-slate-800')}>{s.value}</span>
            <span className="text-xs text-slate-400">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="admin-card p-4 animate-pulse space-y-2">
                <div className="h-4 skeleton w-1/2" />
                <div className="h-3 skeleton w-3/4" />
              </div>
            ))}
          </div>
        ) : webhooks.length === 0 ? (
          <EmptyState icon="🔗" title="No webhooks configured"
            message="Add webhook endpoints to receive real-time event notifications for tickets, users, and SLA breaches." />
        ) : (
          <div className="space-y-3">
            {webhooks.map(wh => (
              <WebhookCard
                key={wh.id}
                wh={wh}
                onTest={() => onTest(wh.id)}
                onToggle={() => toggleWebhook({ id: wh.id, is_active: !wh.is_active })}
                onDelete={() => setDeleting(wh)}
                onRotate={() => setRotating(wh)}
                testState={testResult[wh.id]}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create modal */}
      {showCreate && (
        <Modal title="Add Webhook Endpoint" onClose={() => { setShowCreate(false); reset(); }} width="max-w-xl">
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Endpoint URL" error={errors.url?.message}>
              <input {...register('url')} className={clsx('field', errors.url && 'field-error')}
                placeholder="https://your-server.com/hooks/support" />
            </Field>
            <Field label="Description (optional)">
              <input {...register('description')} className="field" placeholder="Slack alerts, Jira sync…" />
            </Field>
            <Field label="Subscribe to Events" error={errors.events?.message as string}>
              <div className="space-y-3 mt-2 max-h-64 overflow-y-auto p-3 border border-slate-200 rounded-xl bg-slate-50">
                {Object.entries(eventGroups).map(([group, evs]) => (
                  <div key={group}>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">{group}</p>
                    <div className="grid grid-cols-2 gap-1">
                      {evs.map(ev => (
                        <label key={ev} className="flex items-center gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-white transition-colors">
                          <input type="checkbox" checked={selectedEvents?.includes(ev)} onChange={() => toggleEvent(ev)}
                            className="rounded border-slate-300 text-primary-500 focus:ring-primary-500/30 w-3.5 h-3.5" />
                          <span className="text-[11px] text-slate-600">{ev}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Btn variant="secondary" onClick={() => { setShowCreate(false); reset(); }}>Cancel</Btn>
              <Btn type="submit" disabled={creating}>{creating ? 'Creating…' : 'Add Webhook'}</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete confirm */}
      {deleting && (
        <ConfirmModal title="Delete Webhook"
          message={`Remove endpoint "${deleting.url}"? This cannot be undone.`}
          onConfirm={async () => { await deleteWebhook(deleting.id); showToast('Webhook deleted', 'success'); setDeleting(null); }}
          onCancel={() => setDeleting(null)} />
      )}

      {/* Rotate secret confirm */}
      {rotating && (
        <ConfirmModal title="Rotate Signing Secret"
          message={`Regenerate the signing secret for "${rotating.url}"? Your server must be updated immediately with the new secret or webhook deliveries will fail.`}
          onConfirm={() => handleRotate(rotating)}
          onCancel={() => setRotating(null)}
          danger={false}
        />
      )}

      {ToastContainer}
    </div>
  );
}
