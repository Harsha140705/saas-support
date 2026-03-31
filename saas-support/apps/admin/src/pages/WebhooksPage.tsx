import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useListWebhooksQuery, useCreateWebhookMutation, useToggleWebhookMutation, useDeleteWebhookMutation, useTestWebhookMutation, WEBHOOK_EVENTS } from '../api/adminApi';
import type { WebhookEndpoint } from '../api/adminApi';
import { Modal, ConfirmModal, EmptyState, Field, Section, Btn, SkeletonRow } from '../components/shared';
import { formatRelative } from '@support/utils';
import { clsx } from 'clsx';

const webhookSchema = z.object({
  url:         z.string().url('Valid URL required'),
  description: z.string().optional(),
  events:      z.array(z.string()).min(1, 'Select at least one event'),
});
type WebhookForm = z.infer<typeof webhookSchema>;

export default function WebhooksPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [deleting, setDeleting]     = useState<WebhookEndpoint | null>(null);
  const [testResult, setTestResult] = useState<Record<string, string>>({});

  const { data, isLoading } = useListWebhooksQuery();
  const webhooks = data?.data ?? [];

  const [createWebhook, { isLoading: creating }] = useCreateWebhookMutation();
  const [toggleWebhook]                          = useToggleWebhookMutation();
  const [deleteWebhook]                          = useDeleteWebhookMutation();
  const [testWebhook]                             = useTestWebhookMutation();

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<WebhookForm>({
    resolver: zodResolver(webhookSchema),
    defaultValues: { events: [] },
  });
  const selectedEvents = watch('events');

  const onSubmit = handleSubmit(async (d) => {
    await createWebhook(d).unwrap();
    reset(); setShowCreate(false);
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
    } catch {
      setTestResult(r => ({ ...r, [id]: 'failed' }));
    }
    setTimeout(() => setTestResult(r => { const n = { ...r }; delete n[id]; return n; }), 4000);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60 flex-shrink-0">
        <div>
          <h1 className="text-base font-bold text-neutral-100">Webhooks</h1>
          <p className="text-xs text-neutral-500 mt-0.5">HTTP callbacks for real-time event notifications</p>
        </div>
        <Btn onClick={() => setShowCreate(true)}>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
          Add Webhook
        </Btn>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        {isLoading ? (
          <Section><table className="admin-table w-full"><tbody>{Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} cols={5} />)}</tbody></table></Section>
        ) : webhooks.length === 0 ? (
          <EmptyState icon="🔗" title="No webhooks configured" message="Add webhook endpoints to receive real-time event notifications." />
        ) : (
          webhooks.map((wh) => (
            <div key={wh.id} className={clsx('admin-in rounded-2xl border p-4 transition-all', wh.is_active ? 'border-neutral-800/60 bg-neutral-900/60' : 'border-neutral-800/30 bg-neutral-900/30 opacity-60')}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={clsx('w-2 h-2 rounded-full flex-shrink-0 mt-1.5', wh.is_active ? 'bg-green-500' : 'bg-neutral-600')} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-neutral-200 truncate">{wh.url}</p>
                    {wh.description && <p className="text-xs text-neutral-500">{wh.description}</p>}
                    <p className="text-[10px] text-neutral-600 mt-0.5">
                      {wh.last_triggered_at ? `Last triggered ${formatRelative(wh.last_triggered_at)}` : 'Never triggered'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {/* Test button */}
                  <button onClick={() => onTest(wh.id)}
                    className={clsx('px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-all',
                      testResult[wh.id] === 'success' ? 'bg-green-500/15 text-green-400 border-green-500/25'
                      : testResult[wh.id] === 'failed' ? 'bg-red-500/15 text-red-400 border-red-500/25'
                      : 'border-neutral-700/50 text-neutral-400 hover:text-neutral-200')}>
                    {testResult[wh.id] === 'testing' ? '⟳ Testing' : testResult[wh.id] === 'success' ? '✓ OK' : testResult[wh.id] === 'failed' ? '✗ Failed' : '▶ Test'}
                  </button>
                  {/* Active toggle */}
                  <button onClick={() => toggleWebhook({ id: wh.id, is_active: !wh.is_active })}
                    className={clsx('px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-all',
                      wh.is_active ? 'bg-green-500/10 text-green-400 border-green-500/20 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20'
                      : 'bg-neutral-700/20 text-neutral-500 border-neutral-700/30 hover:bg-green-500/10 hover:text-green-400')}>
                    {wh.is_active ? 'Active' : 'Inactive'}
                  </button>
                  <Btn size="sm" variant="danger" onClick={() => setDeleting(wh)}>Del</Btn>
                </div>
              </div>
              {/* Events */}
              <div className="flex flex-wrap gap-1.5 mt-3 ml-5">
                {wh.events.map(ev => (
                  <span key={ev} className="text-[10px] bg-neutral-800 text-neutral-400 px-1.5 py-0.5 rounded">{ev}</span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create modal */}
      {showCreate && (
        <Modal title="Add Webhook" onClose={() => { setShowCreate(false); reset(); }} width="max-w-xl">
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Endpoint URL" error={errors.url?.message}>
              <input {...register('url')} className={clsx('field', errors.url && 'field-error')} placeholder="https://your-server.com/hooks/support" />
            </Field>
            <Field label="Description">
              <input {...register('description')} className="field" placeholder="Slack notification, Jira sync…" />
            </Field>
            <Field label="Events to subscribe" error={errors.events?.message}>
              <div className="grid grid-cols-2 gap-1.5 mt-1 max-h-48 overflow-y-auto rounded-xl border border-neutral-700/40 p-3 bg-neutral-800/30">
                {WEBHOOK_EVENTS.map(ev => (
                  <label key={ev} className="flex items-center gap-2 cursor-pointer p-1 hover:bg-neutral-700/20 rounded">
                    <input type="checkbox" checked={selectedEvents?.includes(ev)} onChange={() => toggleEvent(ev)}
                      className="rounded border-neutral-600 bg-neutral-800 text-primary-500 focus:ring-primary-500/30" />
                    <span className="text-[11px] text-neutral-400">{ev}</span>
                  </label>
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

      {deleting && (
        <ConfirmModal title="Delete Webhook" message={`Remove endpoint "${deleting.url}"?`}
          onConfirm={async () => { await deleteWebhook(deleting.id); setDeleting(null); }}
          onCancel={() => setDeleting(null)} />
      )}
    </div>
  );
}
