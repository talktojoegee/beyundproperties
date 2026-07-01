'use client';

import { ACCESS_TOKEN_REFRESH_LEAD_MS } from '@saas/constants';

let sessionTimer: ReturnType<typeof setTimeout> | null = null;
let accessTimer: ReturnType<typeof setTimeout> | null = null;

export function clearSessionTimers(): void {
  if (sessionTimer) {
    clearTimeout(sessionTimer);
    sessionTimer = null;
  }
  if (accessTimer) {
    clearTimeout(accessTimer);
    accessTimer = null;
  }
}

export function scheduleSessionExpiry(
  expiresAt: number,
  onExpired: () => void,
): void {
  if (sessionTimer) {
    clearTimeout(sessionTimer);
  }

  const delay = Math.max(0, expiresAt - Date.now());
  sessionTimer = setTimeout(onExpired, delay);
}

export function scheduleAccessRefresh(
  expiresAt: number,
  onRefresh: () => void,
): void {
  if (accessTimer) {
    clearTimeout(accessTimer);
  }

  const delay = Math.max(
    0,
    expiresAt - Date.now() - ACCESS_TOKEN_REFRESH_LEAD_MS,
  );
  accessTimer = setTimeout(() => void onRefresh(), delay);
}
