'use client';

import { getApiBaseUrl } from '@saas/api-client';
import { getAccessToken, getTenantSlug } from '@saas/stores';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

let connected = false;
const listeners = new Set<(value: boolean) => void>();

function setConnected(value: boolean) {
  if (connected === value) {
    return;
  }
  connected = value;
  for (const listener of listeners) {
    listener(value);
  }
}

export function getChatRealtimeConnected() {
  return connected;
}

export function subscribeChatRealtimeConnected(
  listener: (value: boolean) => void,
) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function chatPollInterval(fallbackMs: number): number | false {
  if (
    typeof document !== 'undefined' &&
    document.visibilityState === 'hidden'
  ) {
    return false;
  }
  if (getChatRealtimeConnected()) {
    return false;
  }
  return fallbackMs;
}

export function chatRoomsPollInterval() {
  return chatPollInterval(15_000);
}

export function chatUnreadPollInterval() {
  return chatPollInterval(20_000);
}

export function chatMessagesPollInterval() {
  return chatPollInterval(10_000);
}

/**
 * Subscribe to chat SSE; disables React Query polling while connected.
 */
export function useChatRealtime(enabled = true) {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(getChatRealtimeConnected());

  useEffect(() => subscribeChatRealtimeConnected(setIsConnected), []);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    const connect = async () => {
      const token = getAccessToken();
      if (!token) {
        setConnected(false);
        return;
      }

      try {
        const headers: Record<string, string> = {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
        };
        const tenantSlug = getTenantSlug();
        if (tenantSlug) {
          headers['x-tenant-slug'] = tenantSlug;
        }

        const response = await fetch(`${getApiBaseUrl()}/chat/events`, {
          headers,
          credentials: 'include',
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error(`SSE failed: ${response.status}`);
        }

        setConnected(true);
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split('\n\n');
          buffer = chunks.pop() ?? '';

          for (const chunk of chunks) {
            const dataLine = chunk
              .split('\n')
              .find((line) => line.startsWith('data:'));
            if (!dataLine) {
              continue;
            }
            const raw = dataLine.slice(5).trim();
            if (!raw || raw === '{"type":"ping"}' || raw.includes('"ping"')) {
              continue;
            }
            try {
              const event = JSON.parse(raw) as { type?: string };
              if (event.type === 'ping' || event.type === 'connected') {
                continue;
              }
              void queryClient.invalidateQueries({ queryKey: ['chat'] });
            } catch {
              // ignore malformed frames
            }
          }
        }
      } catch {
        // fall through to reconnect
      } finally {
        setConnected(false);
      }

      if (!cancelled && !controller.signal.aborted) {
        retryTimer = setTimeout(() => {
          void connect();
        }, 5_000);
      }
    };

    void connect();

    return () => {
      cancelled = true;
      controller.abort();
      if (retryTimer) {
        clearTimeout(retryTimer);
      }
      setConnected(false);
    };
  }, [enabled, queryClient]);

  return { isConnected };
}
