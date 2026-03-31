import { useEffect, useRef, type ReactNode } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '@support/store';
import {
  setCredentials,
  setLoading,
  logout,
  updateAccessToken,
  prependNotification,
  incrementUnreadCount,
  setUnreadCount,
} from '@support/store';
import { useWebSocket } from '@support/hooks';
import type { WebSocketMessage } from '@support/hooks';
import type { Notification } from '@support/types';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

interface Props {
  children: ReactNode;
}

export function AuthProvider({ children }: Props) {
  const dispatch = useDispatch<AppDispatch>();
  const { accessToken, tenantId, user } = useSelector((s: RootState) => ({
    accessToken: s.auth.accessToken,
    tenantId: s.auth.tenantId,
    user: s.auth.user,
  }));

  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Bootstrap: try to restore session from localStorage ──────────────────
  useEffect(() => {
    async function restoreSession() {
      const storedRefreshToken = localStorage.getItem('refresh_token');
      const storedTenantId = localStorage.getItem('tenant_id');
      if (!storedRefreshToken || !storedTenantId) {
        dispatch(setLoading(false));
        return;
      }
      try {
        const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: storedRefreshToken }),
        });
        if (!res.ok) throw new Error('Refresh failed');
        const data = await res.json();
        if (!data.success) throw new Error('Refresh failed');

        dispatch(
          updateAccessToken({
            accessToken: data.data.access_token,
            sessionExpiresAt: data.data.expires_at,
          }),
        );

        // Also fetch /me to get full user object
        const meRes = await fetch(`${API_BASE}/api/v1/auth/me`, {
          headers: {
            Authorization: `Bearer ${data.data.access_token}`,
            'X-Tenant-ID': storedTenantId,
          },
        });
        if (!meRes.ok) throw new Error('Me fetch failed');
        const meData = await meRes.json();

        dispatch(
          setCredentials({
            user: meData.data,
            tenantId: storedTenantId,
            tenantSlug: localStorage.getItem('tenant_slug') ?? '',
            accessToken: data.data.access_token,
            refreshToken: storedRefreshToken,
            sessionExpiresAt: data.data.expires_at,
          }),
        );
      } catch {
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('tenant_id');
        localStorage.removeItem('tenant_slug');
        dispatch(setLoading(false));
      }
    }

    restoreSession();
  }, [dispatch]);

  // ── Persist tokens when they change ──────────────────────────────────────
  useEffect(() => {
    const storedRefresh = localStorage.getItem('refresh_token');
    if (accessToken && tenantId && storedRefresh) {
      localStorage.setItem('tenant_id', tenantId);
    }
  }, [accessToken, tenantId]);

  // ── Auto-refresh 5 min before expiry ─────────────────────────────────────
  const sessionExpiresAt = useSelector((s: RootState) => s.auth.sessionExpiresAt);
  useEffect(() => {
    if (!sessionExpiresAt) return;
    const expiresMs = new Date(sessionExpiresAt).getTime() - Date.now();
    const refreshIn = Math.max(0, expiresMs - 5 * 60 * 1000);

    refreshTimer.current = setTimeout(async () => {
      const refreshToken = localStorage.getItem('refresh_token');
      if (!refreshToken) return;
      try {
        const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
        const data = await res.json();
        if (data.success) {
          dispatch(
            updateAccessToken({
              accessToken: data.data.access_token,
              sessionExpiresAt: data.data.expires_at,
            }),
          );
        }
      } catch {
        dispatch(logout());
      }
    }, refreshIn);

    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [sessionExpiresAt, dispatch]);

  // ── WebSocket for real-time updates ──────────────────────────────────────
  const { subscribe } = useWebSocket({
    url: `${import.meta.env.VITE_WS_URL ?? 'ws://localhost:8000'}/ws/connect`,
    tenantId: tenantId ?? '',
    token: accessToken ?? '',
    enabled: Boolean(accessToken && tenantId),
  });

  // Subscribe to notification events
  useEffect(() => {
    if (!accessToken || !tenantId) return;
    const unsub = subscribe<{ unread_count?: number } & Notification>(
      'notification.new',
      (msg: WebSocketMessage<{ unread_count?: number } & Notification>) => {
        const notif = msg.payload;
        dispatch(prependNotification(notif as unknown as Notification));
        dispatch(incrementUnreadCount());
      },
    );
    return unsub;
  }, [accessToken, tenantId, subscribe, dispatch]);

  return <>{children}</>;
}
