import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { clsx } from 'clsx';

const schema = z.object({
  tenant_name: z.string().min(2, 'Company name must be at least 2 characters'),
  tenant_slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, 'Only lowercase letters, numbers, and hyphens'),
  name:         z.string().min(2, 'Full name required'),
  email:        z.string().email('Invalid email'),
  support_email: z.string().email('Invalid support email'),
  password:     z.string().min(8, 'Minimum 8 characters').regex(/[A-Z]/, 'Needs an uppercase letter').regex(/[0-9]/, 'Needs a number'),
});

type FormData = z.infer<typeof schema>;

const API_BASE = import.meta.env.VITE_API_URL ?? '';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    setServerError('');
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setServerError(json.detail || json.message || 'Registration failed');
        return;
      }
      localStorage.setItem('refresh_token', json.data.refresh_token);
      localStorage.setItem('tenant_id', json.data.user.tenant_id);
      localStorage.setItem('tenant_slug', data.tenant_slug);
      navigate('/dashboard');
    } catch {
      setServerError('Network error — please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (error?: { message?: string }) =>
    clsx(
      'w-full bg-neutral-800/60 border rounded-xl px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 transition-all',
      error ? 'border-red-500/60 focus:ring-red-500/40' : 'border-neutral-700/60 focus:ring-primary-500/40',
    );

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-950 p-4">
      <div className="pointer-events-none fixed inset-0 flex items-start justify-end overflow-hidden">
        <div className="w-[500px] h-[500px] rounded-full bg-violet-500/8 blur-3xl -mt-20 -mr-20" />
      </div>

      <div className="relative w-full max-w-lg">
        <div className="flex items-center justify-center mb-8 gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636A9 9 0 1 1 5.636 18.364M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
          </div>
          <span className="text-xl font-bold text-neutral-100 tracking-tight">SaaS Support</span>
        </div>

        <div className="glass rounded-2xl p-8 shadow-2xl shadow-black/40">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-neutral-100">Create a workspace</h1>
            <p className="text-sm text-neutral-400 mt-1">Set up your team's support hub in seconds</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">Company name</label>
                <input {...register('tenant_name')} placeholder="Acme Inc." className={inputClass(errors.tenant_name)} />
                {errors.tenant_name && <p className="mt-1 text-xs text-red-400">{errors.tenant_name.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">Workspace URL</label>
                <div className="relative flex items-center">
                  <input {...register('tenant_slug')} placeholder="acme" className={clsx(inputClass(errors.tenant_slug), 'pr-16')} />
                  <span className="absolute right-3 text-xs text-neutral-500 select-none">.io</span>
                </div>
                {errors.tenant_slug && <p className="mt-1 text-xs text-red-400">{errors.tenant_slug.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Your full name</label>
              <input {...register('name')} placeholder="Jane Smith" className={inputClass(errors.name)} />
              {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">Your email</label>
                <input {...register('email')} type="email" placeholder="jane@acme.com" className={inputClass(errors.email)} />
                {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">Support email</label>
                <input {...register('support_email')} type="email" placeholder="support@acme.com" className={inputClass(errors.support_email)} />
                {errors.support_email && <p className="mt-1 text-xs text-red-400">{errors.support_email.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Password</label>
              <input {...register('password')} type="password" placeholder="Min. 8 chars, 1 uppercase, 1 number" className={inputClass(errors.password)} />
              {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>}
            </div>

            {serverError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">{serverError}</div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold text-sm hover:from-primary-400 hover:to-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary-500/20 active:scale-[0.99]"
            >
              {isSubmitting ? 'Creating workspace…' : 'Create workspace'}
            </button>

            <p className="text-center text-xs text-neutral-500">
              By creating a workspace you agree to our{' '}
              <a href="#" className="text-primary-400 hover:underline">Terms of Service</a>.
            </p>
          </form>

          <p className="mt-4 text-center text-xs text-neutral-500">
            Already have a workspace?{' '}
            <Link to="/auth/login" className="text-primary-400 hover:text-primary-300 transition-colors font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
