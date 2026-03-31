import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useListSlaQuery, useCreateSlaMutation, useUpdateSlaMutation, useDeleteSlaMutation } from '../api/adminApi';
import type { SlaPolicy } from '../api/adminApi';
import { Modal, ConfirmModal, EmptyState, PriorityBadge, Field, Section, Btn, SkeletonRow } from '../components/shared';
import { clsx } from 'clsx';

const PRIORITIES = ['low', 'medium', 'high', 'critical'];

const slaSchema = z.object({
  name:                 z.string().min(2, 'Name required'),
  priority:             z.enum(['low', 'medium', 'high', 'critical']),
  description:          z.string().optional(),
  first_response_hours: z.number({ invalid_type_error: 'Required' }).min(0.25).max(168),
  resolution_hours:     z.number({ invalid_type_error: 'Required' }).min(1).max(720),
  is_default:           z.boolean().default(false),
  business_hours_only:  z.boolean().default(false),
});
type SlaForm = z.infer<typeof slaSchema>;

export default function SLAPoliciesPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing]       = useState<SlaPolicy | null>(null);
  const [deleting, setDeleting]     = useState<SlaPolicy | null>(null);

  const { data, isLoading } = useListSlaQuery();
  const policies = data?.data ?? [];

  const [createSla, { isLoading: creating }] = useCreateSlaMutation();
  const [updateSla, { isLoading: updating }] = useUpdateSlaMutation();
  const [deleteSla]                          = useDeleteSlaMutation();

  const form = useForm<SlaForm>({ resolver: zodResolver(slaSchema), defaultValues: { priority: 'medium', first_response_hours: 4, resolution_hours: 24 } });

  const onSubmit = form.handleSubmit(async (d) => {
    if (editing) {
      await updateSla({ id: editing.id, ...d }).unwrap();
      setEditing(null);
    } else {
      await createSla(d as SlaForm & { is_default: boolean; business_hours_only: boolean }).unwrap();
      setShowCreate(false);
    }
    form.reset();
  });

  const openEdit = (p: SlaPolicy) => {
    form.reset({ name: p.name, priority: p.priority as SlaForm['priority'], description: p.description, first_response_hours: p.first_response_hours, resolution_hours: p.resolution_hours, is_default: p.is_default, business_hours_only: p.business_hours_only });
    setEditing(p);
  };

  const isOpen = showCreate || !!editing;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60 flex-shrink-0">
        <h1 className="text-base font-bold text-neutral-100">SLA Policies</h1>
        <Btn onClick={() => { form.reset(); setShowCreate(true); }}>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
          New Policy
        </Btn>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        <Section>
          <table className="admin-table w-full">
            <thead>
              <tr><th>Name</th><th>Priority</th><th>First Response</th><th>Resolution</th><th>Scope</th><th>Default</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} cols={7} />)
                : policies.map((p) => (
                <tr key={p.id}>
                  <td>
                    <p className="font-medium text-neutral-200 text-xs">{p.name}</p>
                    {p.description && <p className="text-[11px] text-neutral-500">{p.description}</p>}
                  </td>
                  <td><PriorityBadge priority={p.priority} /></td>
                  <td className="text-xs font-medium text-amber-300">{p.first_response_hours}h</td>
                  <td className="text-xs font-medium text-violet-300">{p.resolution_hours}h</td>
                  <td className="text-xs text-neutral-500">{p.business_hours_only ? '🏢 Bus. hrs' : '🌐 24/7'}</td>
                  <td>
                    {p.is_default && <span className="text-[10px] text-green-400 bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full">Default</span>}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <Btn size="sm" variant="secondary" onClick={() => openEdit(p)}>Edit</Btn>
                      <Btn size="sm" variant="danger" onClick={() => setDeleting(p)}>Del</Btn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!isLoading && policies.length === 0 && (
            <EmptyState icon="⏱️" title="No SLA policies" message="Create policies to enforce response time targets." />
          )}
        </Section>
      </div>

      {/* Create / Edit modal */}
      {isOpen && (
        <Modal title={editing ? `Edit — ${editing.name}` : 'New SLA Policy'} onClose={() => { setShowCreate(false); setEditing(null); form.reset(); }}>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Policy Name" error={form.formState.errors.name?.message}>
                <input {...form.register('name')} className={clsx('field', form.formState.errors.name && 'field-error')} placeholder="Standard SLA" />
              </Field>
              <Field label="Priority" error={form.formState.errors.priority?.message}>
                <select {...form.register('priority')} className="field">
                  {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Description">
              <input {...form.register('description')} className="field" placeholder="Optional description" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="First Response (hours)" error={form.formState.errors.first_response_hours?.message}>
                <input {...form.register('first_response_hours', { valueAsNumber: true })} type="number" step="0.25" className={clsx('field', form.formState.errors.first_response_hours && 'field-error')} />
              </Field>
              <Field label="Resolution (hours)" error={form.formState.errors.resolution_hours?.message}>
                <input {...form.register('resolution_hours', { valueAsNumber: true })} type="number" className={clsx('field', form.formState.errors.resolution_hours && 'field-error')} />
              </Field>
            </div>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input {...form.register('business_hours_only')} type="checkbox" className="rounded border-neutral-600 bg-neutral-800 text-primary-500 focus:ring-primary-500/30" />
                <span className="text-xs text-neutral-400">Business hours only</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input {...form.register('is_default')} type="checkbox" className="rounded border-neutral-600 bg-neutral-800 text-primary-500 focus:ring-primary-500/30" />
                <span className="text-xs text-neutral-400">Set as default</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Btn variant="secondary" onClick={() => { setShowCreate(false); setEditing(null); form.reset(); }}>Cancel</Btn>
              <Btn type="submit" disabled={creating || updating}>{creating || updating ? 'Saving…' : editing ? 'Save Changes' : 'Create Policy'}</Btn>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmModal title="Delete SLA Policy" message={`Delete "${deleting.name}"? Tickets using this policy will fall back to default.`}
          onConfirm={async () => { await deleteSla(deleting.id); setDeleting(null); }}
          onCancel={() => setDeleting(null)} />
      )}
    </div>
  );
}
