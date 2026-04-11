import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { clsx } from 'clsx';

const schema = z.object({
  tenant_slug: z.string().min(1),
  email: z.string().email(),
});
type FormData = z.infer<typeof schema>;

const API_BASE = import.meta.env.VITE_API_URL ?? '';

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    await fetch(`${API_BASE}/api/v1/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    setIsLoading(false);
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-950 p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center mb-8 gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636A9 9 0 1 1 5.636 18.364" />
            </svg>
          </div>
          <span className="text-xl font-bold text-neutral-100 tracking-tight">SaaS Support</span>
        </div>

        <div className="glass rounded-2xl p-8 shadow-2xl shadow-black/40">
          {submitted ? (
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-green-500/15 mb-2">
                <svg className="w-7 h-7 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-neutral-100">Check your inbox</h2>
              <p className="text-sm text-neutral-400">If that email is registered, a reset link has been sent. Check your spam too.</p>
              <Link to="/auth/login" className="inline-block mt-2 text-sm text-primary-400 hover:text-primary-300 transition-colors">
                ← Back to login
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-neutral-100">Forgot password?</h1>
                <p className="text-sm text-neutral-400 mt-1">We'll send a reset link to your email</p>
              </div>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1.5">Workspace URL</label>
                  <input {...register('tenant_slug')} placeholder="your-company"
                    className={clsx('w-full bg-neutral-800/60 border rounded-xl px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 transition-all',
                      errors.tenant_slug ? 'border-red-500/60 focus:ring-red-500/40' : 'border-neutral-700/60 focus:ring-primary-500/40')} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1.5">Email</label>
                  <input {...register('email')} type="email" placeholder="you@company.com"
                    className={clsx('w-full bg-neutral-800/60 border rounded-xl px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 transition-all',
                      errors.email ? 'border-red-500/60 focus:ring-red-500/40' : 'border-neutral-700/60 focus:ring-primary-500/40')} />
                </div>
                <button type="submit" disabled={isLoading}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold text-sm disabled:opacity-50 transition-all shadow-lg shadow-primary-500/20">
                  {isLoading ? 'Sending…' : 'Send reset link'}
                </button>
              </form>
              <p className="mt-4 text-center text-xs text-neutral-500">
                <Link to="/auth/login" className="text-primary-400 hover:text-primary-300 transition-colors">← Back to login</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
