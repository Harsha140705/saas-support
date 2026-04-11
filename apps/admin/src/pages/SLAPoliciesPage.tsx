import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useListSlaQuery, useCreateSlaMutation, useUpdateSlaMutation, useDeleteSlaMutation } from '../api/adminApi';
import type { SlaPolicy } from '../api/adminApi';
import { Modal, ConfirmModal, EmptyState, PriorityBadge, Field, Btn, PageHeader, useToast } from '../components/shared';
import { clsx } from 'clsx';
import { Plus, Star, Clock, Building2 } from 'lucide-react';

const PRIORITIES = ['low', 'medium', 'high', 'critical'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PRIORITY_COLOR: Record<string, string> = {
  critical: 'border-l-red-500',
  high:     'border-l-amber-500',
  medium:   'border-l-blue-500',
  low:      'border-l-slate-300',
};

// ── Business Hours Schedule ───────────────────────────────────────────────────
type DaySchedule = { enabled: boolean; start: string; end: string };
type WeekSchedule = Record<string, DaySchedule>;
const defaultSchedule = (): WeekSchedule =>
  DAYS.reduce((acc, d) => ({
    ...acc,
    [d]: { enabled: d !== 'Sat' && d !== 'Sun', start: '09:00', end: '18:00' },
  }), {});

function BusinessHoursScheduler({ value, onChange }: {
  value: WeekSchedule;
  onChange: (v: WeekSchedule) => void;
}) {
  const update = (day: string, patch: Partial<DaySchedule>) => {
    onChange({ ...value, [day]: { ...value[day], ...patch } });
  };

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200">
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Weekly Schedule</p>
      </div>
      <div className="divide-y divide-slate-100">
        {DAYS.map(d => {
          const ds = value[d] ?? { enabled: false, start: '09:00', end: '18:00' };
          return (
            <div key={d} className={clsx('flex items-center gap-3 px-4 py-2.5 transition-colors', !ds.enabled && 'bg-slate-50/60 opacity-60')}>
              <label className="flex items-center gap-2 cursor-pointer w-16 flex-shrink-0">
                <input type="checkbox" checked={ds.enabled} onChange={e => update(d, { enabled: e.target.checked })}
                  className="rounded border-slate-300 text-primary-500 w-3.5 h-3.5" />
                <span className="text-xs font-semibold text-slate-700">{d}</span>
              </label>
              <input type="time" value={ds.start} onChange={e => update(d, { start: e.target.value })}
                disabled={!ds.enabled}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white w-24 focus:outline-none focus:border-primary-400 disabled:bg-slate-50" />
              <span className="text-xs text-slate-400">→</span>
              <input type="time" value={ds.end} onChange={e => update(d, { end: e.target.value })}
                disabled={!ds.enabled}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white w-24 focus:outline-none focus:border-primary-400 disabled:bg-slate-50" />
              {ds.enabled && (
                <span className="text-[10px] text-emerald-600 font-medium ml-auto">
                  {ds.start} – {ds.end}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── SLA Form Schema ───────────────────────────────────────────────────────────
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

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function SLAPoliciesPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing]       = useState<SlaPolicy | null>(null);
  const [deleting, setDeleting]     = useState<SlaPolicy | null>(null);
  const [schedule, setSchedule]     = useState<WeekSchedule>(defaultSchedule());
  const { showToast, ToastContainer } = useToast();

  const { data, isLoading } = useListSlaQuery();
  const policies = data?.data ?? [];

  const [createSla, { isLoading: creating }] = useCreateSlaMutation();
  const [updateSla, { isLoading: updating }] = useUpdateSlaMutation();
  const [deleteSla] = useDeleteSlaMutation();

  const form = useForm<SlaForm>({
    resolver: zodResolver(slaSchema),
    defaultValues: { priority: 'medium', first_response_hours: 4, resolution_hours: 24, is_default: false, business_hours_only: false },
  });

  const watchBizHours = form.watch('business_hours_only');

  const onSubmit = form.handleSubmit(async (d) => {
    const payload = { ...d, ...(d.business_hours_only ? { business_hours_schedule: schedule } : {}) };
    try {
      if (editing) {
        await updateSla({ id: editing.id, ...payload }).unwrap();
        showToast('SLA policy updated', 'success');
        setEditing(null);
      } else {
        await createSla(payload as any).unwrap();
        showToast('SLA policy created', 'success');
        setShowCreate(false);
      }
      form.reset();
      setSchedule(defaultSchedule());
    } catch {
      showToast('Failed to save SLA policy', 'error');
    }
  });

  const openEdit = (p: SlaPolicy) => {
    form.reset({
      name: p.name, priority: p.priority as SlaForm['priority'],
      description: p.description,
      first_response_hours: p.first_response_hours,
      resolution_hours: p.resolution_hours,
      is_default: p.is_default,
      business_hours_only: p.business_hours_only,
    });
    const storedSchedule = (p as any).business_hours_schedule;
    setSchedule(storedSchedule ?? defaultSchedule());
    setEditing(p);
  };

  const closeModal = () => {
    setShowCreate(false); setEditing(null);
    form.reset(); setSchedule(defaultSchedule());
  };

  const isOpen = showCreate || !!editing;

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <PageHeader
        title="SLA Policies"
        subtitle={`${policies.length} polic${policies.length !== 1 ? 'ies' : 'y'} configured`}
        actions={
          <Btn onClick={() => { form.reset(); setShowCreate(true); }}>
            <Plus className="w-3.5 h-3.5" />
            New Policy
          </Btn>
        }
      />

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {isLoading ? (
          <div className="admin-card overflow-hidden">
            <div className="animate-pulse divide-y divide-slate-100">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-4 py-4">
                  <div className="h-4 skeleton w-1/4" />
                  <div className="h-4 skeleton w-16" />
                  <div className="h-4 skeleton w-12" />
                  <div className="h-4 skeleton w-12" />
                </div>
              ))}
            </div>
          </div>
        ) : policies.length === 0 ? (
          <EmptyState icon="⏱️" title="No SLA policies" message="Create policies to enforce response time targets per ticket priority." />
        ) : (
          <div className="space-y-3">
            {policies.map(p => (
              <div key={p.id} className={clsx(
                'admin-card p-4 flex items-center gap-4 border-l-4 hover:shadow-md transition-all admin-in',
                PRIORITY_COLOR[p.priority] ?? 'border-l-slate-200',
              )}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-bold text-slate-800">{p.name}</p>
                    {p.is_default && (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                        <Star className="w-2.5 h-2.5" /> Default
                      </span>
                    )}
                  </div>
                  {p.description && <p className="text-xs text-slate-500">{p.description}</p>}
                </div>

                <PriorityBadge priority={p.priority} />

                <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg">
                  <Clock className="w-3 h-3 text-amber-500" />
                  <span className="font-semibold text-amber-700">{p.first_response_hours}h</span>
                  <span className="text-slate-400">first response</span>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-violet-50 border border-violet-200 px-2.5 py-1.5 rounded-lg">
                  <Clock className="w-3 h-3 text-violet-500" />
                  <span className="font-semibold text-violet-700">{p.resolution_hours}h</span>
                  <span className="text-slate-400">resolution</span>
                </div>

                <div className="flex items-center gap-1.5 text-xs bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded-lg">
                  <Building2 className="w-3 h-3 text-slate-400" />
                  <span className="text-slate-600">{p.business_hours_only ? 'Business hrs' : '24/7'}</span>
                </div>

                <div className="flex gap-1.5">
                  <Btn size="sm" variant="secondary" onClick={() => openEdit(p)}>Edit</Btn>
                  <Btn size="sm" variant="danger" onClick={() => setDeleting(p)}>Delete</Btn>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit modal */}
      {isOpen && (
        <Modal
          title={editing ? `Edit — ${editing.name}` : 'New SLA Policy'}
          onClose={closeModal}
          width="max-w-xl"
        >
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Policy Name" error={form.formState.errors.name?.message}>
                <input {...form.register('name')} className={clsx('field', form.formState.errors.name && 'field-error')}
                  placeholder="Standard SLA" />
              </Field>
              <Field label="Priority" error={form.formState.errors.priority?.message}>
                <select {...form.register('priority')} className="field">
                  {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Description">
              <input {...form.register('description')} className="field" placeholder="Optional description" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="First Response (hours)" error={form.formState.errors.first_response_hours?.message}>
                <input {...form.register('first_response_hours', { valueAsNumber: true })}
                  type="number" step="0.25"
                  className={clsx('field', form.formState.errors.first_response_hours && 'field-error')} />
              </Field>
              <Field label="Resolution (hours)" error={form.formState.errors.resolution_hours?.message}>
                <input {...form.register('resolution_hours', { valueAsNumber: true })}
                  type="number"
                  className={clsx('field', form.formState.errors.resolution_hours && 'field-error')} />
              </Field>
            </div>

            {/* Flags */}
            <div className="flex items-center gap-6 p-3 bg-slate-50 rounded-xl border border-slate-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input {...form.register('business_hours_only')} type="checkbox"
                  className="rounded border-slate-300 text-primary-500 w-3.5 h-3.5 focus:ring-primary-500/30" />
                <span className="text-xs font-medium text-slate-700">Business hours only</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input {...form.register('is_default')} type="checkbox"
                  className="rounded border-slate-300 text-amber-500 w-3.5 h-3.5 focus:ring-amber-500/30" />
                <span className="text-xs font-medium text-slate-700">Set as default policy</span>
              </label>
            </div>

            {/* Business hours schedule */}
            {watchBizHours && (
              <div>
                <p className="label mb-2">Business Hours Schedule</p>
                <BusinessHoursScheduler value={schedule} onChange={setSchedule} />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Btn variant="secondary" onClick={closeModal}>Cancel</Btn>
              <Btn type="submit" disabled={creating || updating}>
                {creating || updating ? 'Saving…' : editing ? 'Save Changes' : 'Create Policy'}
              </Btn>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmModal title="Delete SLA Policy"
          message={`Delete "${deleting.name}"? Tickets using this policy will fall back to the default.`}
          onConfirm={async () => {
            await deleteSla(deleting.id);
            showToast('SLA policy deleted', 'success');
            setDeleting(null);
          }}
          onCancel={() => setDeleting(null)} />
      )}

      {ToastContainer}
    </div>
  );
}
