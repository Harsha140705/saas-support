import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  useGetTenantQuery, useUpdateTenantMutation,
  useGetSubscriptionQuery, useCreateCheckoutSessionMutation, useCreatePortalSessionMutation,
} from '../api/adminApi';
import { Field, Btn, PageHeader, useToast } from '../components/shared';
import { clsx } from 'clsx';
import {
  Building2, Globe, Palette, Shield, CreditCard,
  Upload, AlertTriangle, Check, Star,
} from 'lucide-react';

const TIMEZONES = [
  'UTC','America/New_York','America/Chicago','America/Denver','America/Los_Angeles',
  'Europe/London','Europe/Paris','Europe/Berlin','Asia/Kolkata','Asia/Tokyo','Asia/Singapore',
  'Australia/Sydney',
];

const PLAN_CARDS = [
  { id: 'starter',    label: 'Starter',    price: '$29',  sub: '5 agents · 500 tickets/mo',  color: 'border-slate-200' },
  { id: 'growth',     label: 'Growth',     price: '$79',  sub: '25 agents · 2k tickets/mo',   color: 'border-primary-200 bg-primary-50/30' },
  { id: 'enterprise', label: 'Enterprise', price: '$199', sub: 'Unlimited · SLA guaranteed',   color: 'border-violet-200' },
] as const;

const tenantSchema = z.object({
  name:           z.string().min(2, 'Name required'),
  support_email:  z.string().email('Valid email required').optional().or(z.literal('')),
  primary_color:  z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Format: #rrggbb').optional().or(z.literal('')),
  timezone:       z.string(),
  custom_domain:  z.string().optional().or(z.literal('')),
});
type TenantForm = z.infer<typeof tenantSchema>;

const STATUS_STYLES: Record<string, string> = {
  past_due:  'text-red-700   bg-red-50   border-red-200',
  trialing:  'text-amber-700 bg-amber-50 border-amber-200',
  active:    'text-emerald-700 bg-emerald-50 border-emerald-200',
  canceled:  'text-slate-600 bg-slate-100 border-slate-200',
  default:   'text-primary-700 bg-primary-50 border-primary-200',
};
function statusStyle(s?: string | null) { return STATUS_STYLES[s ?? ''] ?? STATUS_STYLES.default; }

// ── Section header ────────────────────────────────────────────────────────────
function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
      <div className="w-7 h-7 rounded-lg bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600">
        {icon}
      </div>
      <h3 className="text-sm font-bold text-slate-700">{title}</h3>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function TenantSettingsPage() {
  const { data, isLoading } = useGetTenantQuery();
  const tenant = data?.data;

  const { data: subData } = useGetSubscriptionQuery();
  const sub = subData?.data;

  const [updateTenant, { isLoading: saving, isSuccess }] = useUpdateTenantMutation();
  const [checkout, { isLoading: checkingOut }]            = useCreateCheckoutSessionMutation();
  const [openPortal, { isLoading: openingPortal }]        = useCreatePortalSessionMutation();
  const [upgradingPlan, setUpgradingPlan]                 = useState<string | null>(null);
  const [logoPreview, setLogoPreview]                     = useState<string | null>(null);
  const [mfaEnforced, setMfaEnforced]                     = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { showToast, ToastContainer } = useToast();

  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isDirty } } = useForm<TenantForm>({
    resolver: zodResolver(tenantSchema),
  });

  useEffect(() => {
    if (tenant) {
      reset({
        name:           tenant.name,
        support_email:  tenant.support_email ?? '',
        primary_color:  tenant.primary_color ?? '',
        timezone:       tenant.timezone ?? 'UTC',
        custom_domain:  tenant.custom_domain ?? '',
      });
      if (tenant.logo_url) setLogoPreview(tenant.logo_url);
      setMfaEnforced(!!(tenant.settings as any)?.mfa_enforced);
    }
  }, [tenant, reset]);

  const color = watch('primary_color');

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const b64 = ev.target?.result as string;
      setLogoPreview(b64);
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = handleSubmit(async (d) => {
    try {
      await updateTenant({
        ...d,
        ...(logoPreview && logoPreview !== tenant?.logo_url ? { logo_url: logoPreview } : {}),
        settings: { ...(tenant?.settings ?? {}), mfa_enforced: mfaEnforced },
      }).unwrap();
      showToast('Settings saved successfully', 'success');
    } catch {
      showToast('Failed to save settings', 'error');
    }
  });

  const handleUpgrade = async (plan: string) => {
    setUpgradingPlan(plan);
    try {
      const res = await checkout({ plan }).unwrap();
      if (res.data?.url) window.location.href = res.data.url;
    } catch (err: any) {
      showToast(err?.data?.detail ?? 'Billing error — please try again.', 'error');
    } finally { setUpgradingPlan(null); }
  };

  const handlePortal = async () => {
    try {
      const res = await openPortal().unwrap();
      if (res.data?.url) window.location.href = res.data.url;
    } catch {
      showToast('Could not open billing portal.', 'error');
    }
  };

  const stripeReady  = sub?.stripe_configured;
  const currentPlan  = sub?.plan ?? tenant?.plan ?? 'free';
  const subStatus    = sub?.stripe_subscription_status;
  const periodEnd    = sub?.current_period_end ? new Date(sub.current_period_end) : null;
  const trialEnd     = sub?.trial_ends_at ? new Date(sub.trial_ends_at) : tenant?.trial_ends_at ? new Date(tenant.trial_ends_at) : null;
  const pastDue      = subStatus === 'past_due' || subStatus === 'unpaid';
  const cancelSoon   = sub?.cancel_at_period_end;

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <PageHeader
        title="Tenant Settings"
        subtitle={tenant?.slug ? `Workspace: ${tenant.slug}` : 'Configure your workspace'}
        actions={
          <div className="flex items-center gap-3">
            {isSuccess && (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                <Check className="w-3.5 h-3.5" /> Saved
              </span>
            )}
            <Btn
              onClick={() => { const f = document.getElementById('settings-form') as HTMLFormElement; f?.requestSubmit(); }}
              disabled={saving || !isDirty}
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </Btn>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {isLoading ? (
          <div className="max-w-2xl space-y-4 animate-pulse">
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-16 skeleton rounded-xl" />)}
          </div>
        ) : (
          <form id="settings-form" onSubmit={onSubmit} className="max-w-2xl space-y-5">

            {/* ── General ───────────────────────────────────────────────── */}
            <div className="admin-card p-5">
              <SectionHeader icon={<Building2 className="w-3.5 h-3.5" />} title="General Information" />
              <div className="space-y-4">
                <Field label="Workspace Name" error={errors.name?.message}>
                  <input {...register('name')} className={clsx('field', errors.name && 'field-error')} />
                </Field>
                <Field label="Support Email" error={errors.support_email?.message}>
                  <input {...register('support_email')} type="email"
                    className={clsx('field', errors.support_email && 'field-error')}
                    placeholder="support@company.com" />
                </Field>
                <Field label="Timezone">
                  <select {...register('timezone')} className="field">
                    {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                  </select>
                </Field>
              </div>
            </div>

            {/* ── Branding ──────────────────────────────────────────────── */}
            <div className="admin-card p-5">
              <SectionHeader icon={<Palette className="w-3.5 h-3.5" />} title="Branding" />
              <div className="space-y-4">
                {/* Logo upload */}
                <div>
                  <label className="label">Workspace Logo</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden bg-slate-50 flex-shrink-0">
                      {logoPreview ? (
                        <img src={logoPreview} alt="Logo" className="w-full h-full object-contain" />
                      ) : (
                        <Building2 className="w-6 h-6 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
                      <Btn variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                        <Upload className="w-3 h-3" />
                        {logoPreview ? 'Change Logo' : 'Upload Logo'}
                      </Btn>
                      {logoPreview && (
                        <button type="button" onClick={() => setLogoPreview(null)}
                          className="ml-2 text-xs text-red-500 hover:text-red-600 font-medium">
                          Remove
                        </button>
                      )}
                      <p className="text-[11px] text-slate-400 mt-1.5">PNG, JPG up to 2MB. Recommended: 256×256px</p>
                    </div>
                  </div>
                </div>

                {/* Primary color */}
                <Field label="Brand Primary Color" error={errors.primary_color?.message}
                  hint="Used for buttons, highlights, and accent elements">
                  <div className="flex items-center gap-3">
                    <div className="relative flex-shrink-0">
                      <input
                        type="color"
                        value={color && /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#6366f1'}
                        onChange={e => setValue('primary_color', e.target.value, { shouldDirty: true })}
                        className="w-10 h-10 rounded-xl border border-slate-200 cursor-pointer p-1 bg-white"
                        title="Pick a color"
                      />
                    </div>
                    <input {...register('primary_color')} className={clsx('field flex-1', errors.primary_color && 'field-error')}
                      placeholder="#6366f1" />
                    {color && /^#[0-9a-fA-F]{6}$/.test(color) && (
                      <div className="w-10 h-10 rounded-xl border border-slate-200 flex-shrink-0 shadow-sm"
                        style={{ backgroundColor: color }} />
                    )}
                  </div>
                </Field>
              </div>
            </div>

            {/* ── Domain ────────────────────────────────────────────────── */}
            <div className="admin-card p-5">
              <SectionHeader icon={<Globe className="w-3.5 h-3.5" />} title="Custom Domain" />
              <Field label="Custom Domain" hint="Point your DNS CNAME to support.yourdomain.com">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <input {...register('custom_domain')} className="field"
                    placeholder="support.yourcompany.com" />
                </div>
              </Field>
              <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-700">
                <strong>Setup:</strong> Add a CNAME record pointing to <code className="font-mono bg-blue-100 px-1 rounded">proxy.support.io</code> in your DNS provider, then enter your domain above.
              </div>
            </div>

            {/* ── Auth / Security ───────────────────────────────────────── */}
            <div className="admin-card p-5">
              <SectionHeader icon={<Shield className="w-3.5 h-3.5" />} title="Security & Auth" />
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Enforce MFA for all users</p>
                    <p className="text-xs text-slate-500 mt-0.5">Require two-factor authentication for all team members</p>
                  </div>
                  <button type="button" onClick={() => setMfaEnforced(v => !v)}
                    className={clsx(
                      'relative w-10 h-5 rounded-full border transition-colors flex-shrink-0',
                      mfaEnforced ? 'bg-primary-500 border-primary-500' : 'bg-slate-200 border-slate-300',
                    )}>
                    <span className={clsx(
                      'absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform',
                      mfaEnforced && 'translate-x-5',
                    )} />
                  </button>
                </div>
              </div>
            </div>

            {/* ── Subscription ──────────────────────────────────────────── */}
            <div className="admin-card p-5">
              <SectionHeader icon={<CreditCard className="w-3.5 h-3.5" />} title="Subscription & Billing" />

              {/* Current plan row */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 mb-4">
                <div>
                  <p className="text-sm font-bold text-slate-800 capitalize">{currentPlan} Plan</p>
                  <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap gap-x-2">
                    {tenant?.max_agents && <span>{tenant.max_agents} agents</span>}
                    {trialEnd && <span className="text-amber-600 font-medium">Trial ends {trialEnd.toLocaleDateString()}</span>}
                    {cancelSoon && periodEnd && <span className="text-red-600 font-medium">Cancels {periodEnd.toLocaleDateString()}</span>}
                    {periodEnd && !cancelSoon && <span>Renews {periodEnd.toLocaleDateString()}</span>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {pastDue && (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full animate-pulse">
                      <AlertTriangle className="w-2.5 h-2.5" /> Past Due
                    </span>
                  )}
                  {subStatus && (
                    <span className={clsx('text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wide', statusStyle(subStatus))}>
                      {subStatus}
                    </span>
                  )}
                  <span className={clsx('text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wide', statusStyle('default'))}>
                    {currentPlan}
                  </span>
                </div>
              </div>

              {!stripeReady && (
                <p className="text-xs text-slate-500 mb-4 px-1">
                  Stripe is not configured. Set <code className="bg-slate-100 px-1 rounded font-mono">STRIPE_SECRET_KEY</code> to enable billing.
                </p>
              )}

              {stripeReady && (
                <div className="grid grid-cols-3 gap-2.5 mb-4">
                  {PLAN_CARDS.map(card => {
                    const isCurrent = currentPlan === card.id;
                    const busy = upgradingPlan === card.id && checkingOut;
                    return (
                      <button key={card.id} type="button"
                        disabled={isCurrent || checkingOut}
                        onClick={() => handleUpgrade(card.id)}
                        className={clsx(
                          'relative flex flex-col items-center text-center p-4 rounded-xl border-2 transition-all duration-200',
                          isCurrent
                            ? 'border-primary-400 bg-primary-50 cursor-default shadow-sm'
                            : `${card.color} hover:border-primary-300 hover:shadow-sm cursor-pointer`,
                          checkingOut && !isCurrent && 'opacity-40',
                        )}>
                        {isCurrent && (
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1 text-[9px] font-bold bg-primary-500 text-white px-2 py-0.5 rounded-full uppercase">
                            <Star className="w-2 h-2" /> Current
                          </div>
                        )}
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{card.label}</p>
                        <p className={clsx('text-xl font-black mt-1', isCurrent ? 'text-primary-600' : 'text-slate-800')}>
                          {card.price}<span className="text-xs font-normal text-slate-400">/mo</span>
                        </p>
                        <p className="text-[10px] text-slate-500 mt-1 leading-snug">{card.sub}</p>
                        {!isCurrent && (
                          <span className="mt-3 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-primary-50 border border-primary-200 text-primary-700">
                            {busy ? 'Redirecting…' : 'Upgrade →'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {stripeReady && sub?.stripe_customer_id && (
                <div className="flex justify-end">
                  <button type="button" disabled={openingPortal} onClick={handlePortal}
                    className="text-xs text-primary-600 hover:text-primary-700 font-semibold transition-colors disabled:opacity-40 hover:underline">
                    {openingPortal ? 'Opening portal…' : 'Manage billing & invoices →'}
                  </button>
                </div>
              )}
            </div>

            {/* ── Danger zone ───────────────────────────────────────────── */}
            <div className="admin-card p-5 border-l-4 border-l-red-400">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                <h3 className="text-sm font-bold text-red-700">Danger Zone</h3>
              </div>
              <p className="text-xs text-slate-500 mb-4">These actions are irreversible. Proceed with extreme caution.</p>
              <Btn variant="danger" onClick={() => alert('Contact support to delete your workspace.')}>
                Delete Workspace
              </Btn>
            </div>
          </form>
        )}
      </div>

      {ToastContainer}
    </div>
  );
}
