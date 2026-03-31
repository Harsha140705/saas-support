import { useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import type { AppDispatch } from '@support/store';
import { setCredentials } from '@support/store';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

export default function MfaVerifyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();
  const state = location.state as { mfa_token?: string; tenant_slug?: string } | null;

  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...digits];
    next[index] = value;
    setDigits(next);
    if (value && index < 5) inputs.current[index + 1]?.focus();
    if (next.every(Boolean)) submitCode(next.join(''));
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const submitCode = async (code: string) => {
    if (!state?.mfa_token || !state?.tenant_slug) { setError('Invalid MFA session'); return; }
    setIsLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/mfa/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfa_token: state.mfa_token, code, tenant_slug: state.tenant_slug }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) { setError('Invalid code. Try again.'); setDigits(Array(6).fill('')); inputs.current[0]?.focus(); return; }

      localStorage.setItem('refresh_token', json.data.refresh_token);
      localStorage.setItem('tenant_id', json.data.user.tenant_id);
      localStorage.setItem('tenant_slug', state.tenant_slug);

      dispatch(setCredentials({ user: json.data.user, tenantId: json.data.user.tenant_id, tenantSlug: state.tenant_slug, accessToken: json.data.access_token, refreshToken: json.data.refresh_token, sessionExpiresAt: json.data.expires_at }));
      navigate('/dashboard');
    } catch { setError('Network error'); } finally { setIsLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-950 p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center mb-8 gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
          </div>
          <span className="text-xl font-bold text-neutral-100 tracking-tight">SaaS Support</span>
        </div>

        <div className="glass rounded-2xl p-8 shadow-2xl shadow-black/40">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-neutral-100">Two-factor authentication</h1>
            <p className="text-sm text-neutral-400 mt-2">Enter the 6-digit code from your authenticator app</p>
          </div>

          {/* OTP Inputs */}
          <div className="flex justify-center gap-3 mb-6">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => { inputs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                disabled={isLoading}
                className="w-11 h-14 text-center text-xl font-bold bg-neutral-800/60 border border-neutral-700/60 rounded-xl text-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all disabled:opacity-50"
              />
            ))}
          </div>

          {error && <p className="text-center text-sm text-red-400 mb-4">{error}</p>}

          {isLoading && (
            <div className="flex justify-center">
              <svg className="animate-spin w-6 h-6 text-primary-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
            </div>
          )}

          <p className="text-center text-xs text-neutral-500 mt-4">
            Lost your device?{' '}
            <a href="mailto:support@saas-support.io" className="text-primary-400 hover:underline">Contact support</a>
          </p>
        </div>
      </div>
    </div>
  );
}
