import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useGetTenantQuery, useUpdateTenantMutation } from '../api/adminApi';
import { Field, Btn, Section } from '../components/shared';
import { clsx } from 'clsx';

const TIMEZONES = [
  'UTC','America/New_York','America/Chicago','America/Denver','America/Los_Angeles',
  'Europe/London','Europe/Paris','Europe/Berlin','Asia/Kolkata','Asia/Tokyo','Asia/Singapore',
  'Australia/Sydney',
];

const PLANS = ['starter', 'growth', 'scale', 'enterprise'];

const tenantSchema = z.object({
  name:           z.string().min(2, 'Name required'),
  support_email:  z.string().email('Valid email required').optional().or(z.literal('')),
  primary_color:  z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Hex color e.g. #6366f1').optional().or(z.literal('')),
  timezone:       z.string(),
});
type TenantForm = z.infer<typeof tenantSchema>;

export default function TenantSettingsPage() {
  const { data, isLoading } = useGetTenantQuery();
  const tenant = data?.data;

  const [updateTenant, { isLoading: saving, isSuccess }] = useUpdateTenantMutation();

  const { register, handleSubmit, reset, watch, formState: { errors, isDirty } } = useForm<TenantForm>({
    resolver: zodResolver(tenantSchema),
  });

  useEffect(() => {
    if (tenant) reset({ name: tenant.name, support_email: tenant.support_email ?? '', primary_color: tenant.primary_color ?? '', timezone: tenant.timezone });
  }, [tenant, reset]);

  const color = watch('primary_color');

  const onSubmit = handleSubmit(async (d) => { await updateTenant(d).unwrap(); });

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60 flex-shrink-0">
        <div>
          <h1 className="text-base font-bold text-neutral-100">Tenant Settings</h1>
          <p className="text-xs text-neutral-500 mt-0.5">{tenant?.slug ? `Workspace: ${tenant.slug}` : ''}</p>
        </div>
        {isSuccess && <span className="text-xs text-green-400 font-medium animate-pulse">✓ Saved</span>}
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 max-w-2xl">
        {isLoading ? (
          <div className="space-y-4 animate-pulse">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 bg-neutral-800 rounded-xl" />
            ))}
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-6">
            {/* General */}
            <Section className="p-5 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-neutral-500">General</h3>
              <Field label="Workspace Name" error={errors.name?.message}>
                <input {...register('name')} className={clsx('field', errors.name && 'field-error')} />
              </Field>
              <Field label="Support Email" error={errors.support_email?.message}>
                <input {...register('support_email')} type="email" className={clsx('field', errors.support_email && 'field-error')} placeholder="support@company.com" />
              </Field>
              <Field label="Timezone">
                <select {...register('timezone')} className="field">
                  {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                </select>
              </Field>
            </Section>

            {/* Branding */}
            <Section className="p-5 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Branding</h3>
              <Field label="Primary Colour" error={errors.primary_color?.message}>
                <div className="flex items-center gap-3">
                  <input {...register('primary_color')} className={clsx('field flex-1', errors.primary_color && 'field-error')} placeholder="#6366f1" />
                  {color && /^#[0-9a-fA-F]{6}$/.test(color) && (
                    <div className="w-9 h-9 rounded-xl border border-neutral-700/50 flex-shrink-0" style={{ backgroundColor: color }} />
                  )}
                </div>
              </Field>
            </Section>

            {/* Plan (read-only) */}
            <Section className="p-5 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Subscription</h3>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-neutral-200 capitalize">{tenant?.plan ?? '—'} Plan</p>
                  <p className="text-xs text-neutral-500 mt-0.5">Max {tenant?.max_agents ?? '—'} agents · {tenant?.status}</p>
                </div>
                <span className="text-[10px] text-primary-400 bg-primary-500/10 border border-primary-500/20 px-3 py-1 rounded-full font-medium uppercase tracking-wide">
                  {tenant?.plan}
                </span>
              </div>
              <p className="text-xs text-neutral-600">To change your plan, contact support.</p>
            </Section>

            {/* Danger zone */}
            <Section className="p-5 border-red-500/20 bg-red-500/5 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-red-400">Danger Zone</h3>
              <p className="text-xs text-neutral-500">These actions are irreversible. Proceed with caution.</p>
              <Btn variant="danger" onClick={() => alert('Contact support to delete your workspace.')}>
                Delete Workspace
              </Btn>
            </Section>

            <div className="flex justify-end">
              <Btn type="submit" disabled={saving || !isDirty}>{saving ? 'Saving…' : 'Save Changes'}</Btn>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
