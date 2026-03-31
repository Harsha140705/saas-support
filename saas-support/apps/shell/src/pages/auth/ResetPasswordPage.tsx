import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { clsx } from 'clsx';

const schema = z.object({
  new_password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
  confirm:      z.string(),
}).refine((d) => d.new_password === d.confirm, { message: "Passwords don't match", path: ['confirm'] });

type FormData = z.infer<typeof schema>;
const API_BASE = import.meta.env.VITE_API_URL ?? '';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    if (!token) { setError('Invalid or missing reset token'); return; }
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, new_password: data.new_password }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) { setError(json.message || 'Reset failed'); return; }
      navigate('/auth/login?reset=success');
    } catch { setError('Network error'); } finally { setIsLoading(false); }
  };

  const inputCls = (err?: { message?: string }) =>
    clsx('w-full bg-neutral-800/60 border rounded-xl px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 transition-all',
      err ? 'border-red-500/60 focus:ring-red-500/40' : 'border-neutral-700/60 focus:ring-primary-500/40');

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-950 p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center mb-8 gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <span className="text-xl font-bold text-neutral-100 tracking-tight">SaaS Support</span>
        </div>
        <div className="glass rounded-2xl p-8 shadow-2xl shadow-black/40">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-neutral-100">Reset password</h1>
            <p className="text-sm text-neutral-400 mt-1">Choose a new strong password</p>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">New password</label>
              <input {...register('new_password')} type="password" placeholder="Min. 8 chars" className={inputCls(errors.new_password)} />
              {errors.new_password && <p className="mt-1 text-xs text-red-400">{errors.new_password.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Confirm password</label>
              <input {...register('confirm')} type="password" placeholder="Repeat password" className={inputCls(errors.confirm)} />
              {errors.confirm && <p className="mt-1 text-xs text-red-400">{errors.confirm.message}</p>}
            </div>
            {error && <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">{error}</div>}
            <button type="submit" disabled={isLoading || !token}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold text-sm disabled:opacity-50 transition-all shadow-lg shadow-primary-500/20">
              {isLoading ? 'Resetting…' : 'Reset password'}
            </button>
          </form>
          <p className="mt-4 text-center text-xs">
            <Link to="/auth/login" className="text-primary-400 hover:text-primary-300 text-xs transition-colors">← Back to login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
