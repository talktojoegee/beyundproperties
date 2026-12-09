'use client';

import { ApiClient, ApiError, getApiBaseUrl } from '@saas/api-client';
import {
  getAccessToken,
  getRefreshToken,
  getTenantSlug,
  hasAuthSession,
  isSessionExpired,
  syncAuthToStorage,
  useAuthStore,
  waitForAuthHydration,
} from '@saas/stores';
import { ApiErrorResponse, ApiSuccessResponse, AuthSession } from '@saas/types';
import {
  ForgotPasswordInput,
  LoginInput,
  RegisterApiInput,
  ResetPasswordInput,
} from '@saas/validation';
import {
  clearSessionTimers,
  scheduleAccessRefresh,
  scheduleSessionExpiry,
} from './session-lifecycle';

let client: ApiClient | null = null;
let refreshPromise: Promise<AuthSession | null> | null = null;
let lifecycleInitialized = false;

const PUBLIC_AUTH_PATHS = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/oauth/callback',
  '/portal',
];

export function handleSessionExpired(): void {
  if (typeof window === 'undefined') {
    return;
  }

  clearSessionTimers();
  useAuthStore.getState().clearSession();

  const path = window.location.pathname;
  if (!PUBLIC_AUTH_PATHS.some((prefix) => path.startsWith(prefix))) {
    window.location.href = '/login';
  }
}

function armSessionLifecycle(): void {
  const { sessionExpiresAt, accessTokenExpiresAt } = useAuthStore.getState();

  if (!sessionExpiresAt || isSessionExpired()) {
    return;
  }

  clearSessionTimers();

  scheduleSessionExpiry(sessionExpiresAt, handleSessionExpired);

  if (accessTokenExpiresAt) {
    scheduleAccessRefresh(accessTokenExpiresAt, async () => {
      const session = await refreshSession();
      if (!session) {
        handleSessionExpired();
      }
    });
  }
}

export function initAuthLifecycle(): void {
  if (typeof window === 'undefined' || lifecycleInitialized) {
    return;
  }
  lifecycleInitialized = true;

  void waitForAuthHydration().then(() => {
    if (isSessionExpired()) {
      handleSessionExpired();
      return;
    }
    if (hasAuthSession()) {
      armSessionLifecycle();
    }
  });

  useAuthStore.subscribe((state, prev) => {
    const sessionChanged =
      state.accessToken !== prev.accessToken ||
      state.sessionExpiresAt !== prev.sessionExpiresAt ||
      state.accessTokenExpiresAt !== prev.accessTokenExpiresAt;

    if (!sessionChanged) {
      return;
    }

    if (state.accessToken && state.sessionExpiresAt && !isSessionExpired()) {
      armSessionLifecycle();
      return;
    }

    if (!state.accessToken) {
      clearSessionTimers();
    }
  });
}

export function getApiClient(): ApiClient {
  if (!client) {
    client = new ApiClient({
      baseUrl: getApiBaseUrl(),
      getAccessToken,
      getTenantSlug,
      onUnauthorized: async () => {
        if (isSessionExpired()) {
          handleSessionExpired();
          return false;
        }

        const session = await refreshSession();
        if (session) {
          return true;
        }

        handleSessionExpired();
        return false;
      },
    });
  }
  return client;
}

function applyAuthSession(session: AuthSession): AuthSession {
  if (!session.accessToken || !session.user) {
    throw new Error('Auth response is missing required session data');
  }

  const normalized: AuthSession = {
    ...session,
    refreshToken: session.refreshToken,
  };

  useAuthStore.getState().setSession({
    user: normalized.user,
    tenant: normalized.tenant,
    accessToken: normalized.accessToken,
    refreshToken: normalized.refreshToken ?? '',
    expiresIn: normalized.expiresIn,
    sessionId: normalized.sessionId,
  });
  syncAuthToStorage();
  armSessionLifecycle();

  return normalized;
}

export async function login(input: LoginInput): Promise<AuthSession> {
  const session = await getApiClient().post<AuthSession>('/auth/login', input);
  const applied = applyAuthSession(session);
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('saas-skip-tour-once', '1');
  }
  return applied;
}

export async function register(input: RegisterApiInput): Promise<AuthSession> {
  const session = await getApiClient().post<AuthSession>(
    '/auth/register',
    input,
  );
  const applied = applyAuthSession(session);
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('saas-skip-tour-once', '1');
  }
  return applied;
}

async function postPublicAuth<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  });

  const payload = (await response.json()) as
    | ApiSuccessResponse<T>
    | ApiErrorResponse;

  if (!response.ok || !payload.success) {
    const errorBody = payload as ApiErrorResponse;
    throw new ApiError(
      errorBody.error?.code ?? 'REQUEST_FAILED',
      errorBody.error?.message ?? 'Request failed',
      response.status,
      errorBody.error?.details,
    );
  }

  return payload.data;
}

export async function requestPasswordReset(
  input: ForgotPasswordInput,
): Promise<{ message: string }> {
  return postPublicAuth<{ message: string }>('/auth/forgot-password', input);
}

export async function resetPassword(
  input: ResetPasswordInput,
): Promise<{ message: string }> {
  return postPublicAuth<{ message: string }>('/auth/reset-password', input);
}

export async function verifyEmail(input: {
  token: string;
}): Promise<{ message: string }> {
  return postPublicAuth<{ message: string }>('/auth/verify-email', input);
}

export async function resendVerification(input: {
  email: string;
}): Promise<{ message: string }> {
  return postPublicAuth<{ message: string }>(
    '/auth/resend-verification',
    input,
  );
}

export async function refreshSession(): Promise<AuthSession | null> {
  if (isSessionExpired()) {
    return null;
  }

  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    const payload = refreshToken ? { refreshToken } : {};

    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const body = (await response.json()) as
        | ApiSuccessResponse<AuthSession>
        | { success: false };

      if (!response.ok || !body.success) {
        return null;
      }

      return applyAuthSession(body.data);
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function logout(): Promise<void> {
  try {
    await getApiClient().post('/auth/logout');
  } finally {
    clearSessionTimers();
    useAuthStore.getState().clearSession();
  }
}

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const tenant = useAuthStore((s) => s.tenant);
  const accessToken = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);

  return {
    user,
    tenant,
    accessToken,
    hydrated,
    isAuthenticated: Boolean(accessToken && user) && !isSessionExpired(),
  };
}

export async function ensureSession(): Promise<boolean> {
  await waitForAuthHydration();

  if (isSessionExpired()) {
    handleSessionExpired();
    return false;
  }

  if (hasAuthSession()) {
    armSessionLifecycle();
    return true;
  }

  // Grace period for persist to settle right after login/register redirect.
  if (typeof window !== 'undefined') {
    await new Promise((resolve) => window.setTimeout(resolve, 100));
    if (hasAuthSession()) {
      armSessionLifecycle();
      return true;
    }
  }

  const session = await refreshSession();
  return Boolean(session);
}

export function navigateAfterAuth(router: {
  replace: (href: string) => void;
}): void {
  if (!hasAuthSession()) {
    return;
  }

  syncAuthToStorage();

  if (typeof window === 'undefined') {
    router.replace('/dashboard');
    return;
  }

  // Defer until the App Router is ready (avoids "Router action before init").
  window.requestAnimationFrame(() => {
    router.replace('/dashboard');
  });
}

export { waitForAuthHydration } from '@saas/stores';
