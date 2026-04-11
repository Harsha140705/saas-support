import { useEffect, useRef, useCallback, useState } from 'react';

export type WsStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface WebSocketMessage<T = unknown> {
  event: string;
  payload: T;
  tenantId: string;
  timestamp: string;
}

export type MessageHandler<T = unknown> = (msg: WebSocketMessage<T>) => void;

export interface UseWebSocketOptions {
  url: string;
  tenantId: string;
  token: string;
  onMessage?: MessageHandler;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (event: Event) => void;
  reconnectDelayMs?: number;
  maxReconnectAttempts?: number;
  heartbeatIntervalMs?: number;
  enabled?: boolean;
}

export interface UseWebSocketReturn {
  status: WsStatus;
  send: (event: string, payload: unknown) => void;
  subscribe: <T>(event: string, handler: MessageHandler<T>) => () => void;
  reconnect: () => void;
}

/**
 * useWebSocket — manages a single WebSocket connection with:
 * - Auto-reconnect with exponential back-off
 * - Event-based subscription (event-name → handlers map)
 * - Heartbeat ping/pong to detect stale connections
 * - JWT token auth on connect
 */
export function useWebSocket({
  url,
  tenantId,
  token,
  onMessage,
  onConnect,
  onDisconnect,
  onError,
  reconnectDelayMs = 2000,
  maxReconnectAttempts = 10,
  heartbeatIntervalMs = 30000,
  enabled = true,
}: UseWebSocketOptions): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const [status, setStatus] = useState<WsStatus>('disconnected');
  const reconnectAttempts = useRef(0);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const handlers = useRef<Map<string, Set<MessageHandler>>>(new Map());
  const isMounted = useRef(true);
  const optionsRef = useRef({ onMessage, onConnect, onDisconnect, onError });

  // Keep options ref up to date without re-running connection effect
  useEffect(() => {
    optionsRef.current = { onMessage, onConnect, onDisconnect, onError };
  });

  const clearHeartbeat = useCallback((): void => {
    if (heartbeatTimer.current) {
      clearInterval(heartbeatTimer.current);
      heartbeatTimer.current = null;
    }
  }, []);

  const clearReconnectTimer = useCallback((): void => {
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
  }, []);

  const setupHeartbeat = useCallback(
    (ws: WebSocket): void => {
      clearHeartbeat();
      heartbeatTimer.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ event: 'ping', payload: {}, tenantId, timestamp: new Date().toISOString() }));
        }
      }, heartbeatIntervalMs);
    },
    [clearHeartbeat, heartbeatIntervalMs, tenantId],
  );

  const connect = useCallback((): void => {
    if (!enabled || !isMounted.current) {
      return;
    }
    // Append auth token as query param (server verifies)
    const wsUrl = `${url}?token=${encodeURIComponent(token)}&tenant_id=${encodeURIComponent(tenantId)}`;
    setStatus('connecting');

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = (): void => {
      if (!isMounted.current) {
        ws.close();
        return;
      }
      reconnectAttempts.current = 0;
      setStatus('connected');
      setupHeartbeat(ws);
      optionsRef.current.onConnect?.();
    };

    ws.onmessage = (event: MessageEvent): void => {
      try {
        const msg = JSON.parse(event.data as string) as WebSocketMessage;
        // Skip pong
        if (msg.event === 'pong') {
          return;
        }
        // Route to global handler
        optionsRef.current.onMessage?.(msg);
        // Route to per-event subscribers
        const eventHandlers = handlers.current.get(msg.event);
        if (eventHandlers) {
          eventHandlers.forEach((h) => h(msg));
        }
      } catch {
        // Non-JSON message, ignore
      }
    };

    ws.onerror = (event): void => {
      optionsRef.current.onError?.(event);
      setStatus('error');
    };

    ws.onclose = (): void => {
      clearHeartbeat();
      if (!isMounted.current) {
        return;
      }
      setStatus('disconnected');
      optionsRef.current.onDisconnect?.();

      // Auto-reconnect with delay
      if (reconnectAttempts.current < maxReconnectAttempts && enabled) {
        const delay = Math.min(reconnectDelayMs * 2 ** reconnectAttempts.current, 30000);
        reconnectAttempts.current++;
        reconnectTimer.current = setTimeout(() => {
          if (isMounted.current && enabled) {
            connect();
          }
        }, delay);
      }
    };
  }, [url, token, tenantId, enabled, reconnectDelayMs, maxReconnectAttempts, clearHeartbeat, setupHeartbeat]);

  const disconnect = useCallback((): void => {
    clearReconnectTimer();
    clearHeartbeat();
    if (wsRef.current) {
      wsRef.current.onclose = null; // prevent reconnect loop
      wsRef.current.close();
      wsRef.current = null;
    }
    setStatus('disconnected');
  }, [clearReconnectTimer, clearHeartbeat]);

  // Connect on mount / when enabled changes
  useEffect(() => {
    isMounted.current = true;
    if (enabled && token && tenantId) {
      connect();
    }
    return (): void => {
      isMounted.current = false;
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, url, token, tenantId]);

  const send = useCallback((event: string, payload: unknown): void => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ event, payload, tenantId, timestamp: new Date().toISOString() }),
      );
    }
  }, [tenantId]);

  /**
   * Subscribe to a specific event.
   * Returns an unsubscribe function for use in useEffect cleanup.
   */
  const subscribe = useCallback(<T = unknown>(event: string, handler: MessageHandler<T>): (() => void) => {
    if (!handlers.current.has(event)) {
      handlers.current.set(event, new Set());
    }
    // Cast for internal storage
    handlers.current.get(event)!.add(handler as MessageHandler);
    return (): void => {
      handlers.current.get(event)?.delete(handler as MessageHandler);
    };
  }, []);

  const reconnect = useCallback((): void => {
    disconnect();
    reconnectAttempts.current = 0;
    connect();
  }, [disconnect, connect]);

  return { status, send, subscribe, reconnect };
}
