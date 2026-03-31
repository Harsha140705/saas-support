import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useDispatch } from 'react-redux';
import type { AppDispatch } from '@support/store';
import { setCredentials, setLoading } from '@support/store';
import { clsx } from 'clsx';

const schema = z.object({
  tenant_slug: z.string().min(1, 'Workspace URL required'),
  email:       z.string().email('Invalid email'),
  password:    z.string().min(1, 'Password required'),
});

type FormData = z.infer<typeof schema>;

const API_BASE = import.meta.env.VITE_API_URL ?? '';

export default function LoginPage() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    setServerError('');
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setServerError(json.detail || json.message || 'Login failed');
        return;
      }

      if (json.data.requires_mfa) {
        navigate('/auth/mfa', { state: { mfa_token: json.data.mfa_token, tenant_slug: data.tenant_slug } });
        return;
      }

      // Persist tokens
      localStorage.setItem('refresh_token', json.data.refresh_token);
      localStorage.setItem('tenant_id', json.data.user.tenant_id);
      localStorage.setItem('tenant_slug', data.tenant_slug);

      dispatch(
        setCredentials({
          user: json.data.user,
          tenantId: json.data.user.tenant_id,
          tenantSlug: data.tenant_slug,
          accessToken: json.data.access_token,
          refreshToken: json.data.refresh_token,
          sessionExpiresAt: json.data.expires_at,
        }),
      );
      navigate('/dashboard');
    } catch {
      setServerError('Network error — please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-950 p-4">
      {/* Background radial gradient */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
        <div className="w-[600px] h-[600px] rounded-full bg-primary-500/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center mb-8 gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636A9 9 0 1 1 5.636 18.364M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
          </div>
          <span className="text-xl font-bold text-neutral-100 tracking-tight">SaaS Support</span>
        </div>

        {/* Card */}
        <div className="glass rounded-2xl p-8 shadow-2xl shadow-black/40">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-neutral-100">Sign in</h1>
            <p className="text-sm text-neutral-400 mt-1">Enter your workspace to continue</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Workspace */}
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Workspace URL</label>
              <div className="relative flex items-center">
                <input
                  {...register('tenant_slug')}
                  id="tenant_slug"
                  autoComplete="off"
                  placeholder="your-company"
                  className={clsx(
                    'w-full bg-neutral-800/60 border rounded-xl px-4 py-2.5 pr-36 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 transition-all',
                    errors.tenant_slug ? 'border-red-500/60 focus:ring-red-500/40' : 'border-neutral-700/60 focus:ring-primary-500/40',
                  )}
                />
                <span className="absolute right-3 text-xs text-neutral-500 select-none">.support.io</span>
              </div>
              {errors.tenant_slug && <p className="mt-1 text-xs text-red-400">{errors.tenant_slug.message}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Email</label>
              <input
                {...register('email')}
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                className={clsx(
                  'w-full bg-neutral-800/60 border rounded-xl px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 transition-all',
                  errors.email ? 'border-red-500/60 focus:ring-red-500/40' : 'border-neutral-700/60 focus:ring-primary-500/40',
                )}
              />
              {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-neutral-400">Password</label>
                <Link to="/auth/forgot-password" className="text-xs text-primary-400 hover:text-primary-300 transition-colors">
                  Forgot password?
                </Link>
              </div>
              <input
                {...register('password')}
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className={clsx(
                  'w-full bg-neutral-800/60 border rounded-xl px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 transition-all',
                  errors.password ? 'border-red-500/60 focus:ring-red-500/40' : 'border-neutral-700/60 focus:ring-primary-500/40',
                )}
              />
              {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>}
            </div>

            {/* Server error */}
            {serverError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
                {serverError}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold text-sm hover:from-primary-400 hover:to-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary-500/20 active:scale-[0.99]"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Signing in…
                </span>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-neutral-500">
            New to SaaS Support?{' '}
            <Link to="/auth/register" className="text-primary-400 hover:text-primary-300 transition-colors font-medium">
              Create a workspace
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
