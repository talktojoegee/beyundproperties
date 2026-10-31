import { SESSION_TTL_MS } from '@saas/constants';
import { AuthSession, AuthTenant, AuthUser } from '@saas/types';
import { create } from 'zustand';
import {
  createJSONStorage,
  persist,
  type PersistOptions,
} from 'zustand/middleware';

interface AuthState {
  user: AuthUser | null;
  tenant: AuthTenant | null;
  accessToken: string | null;
  refreshToken: string | null;
  sessionId: string | null;
  sessionExpiresAt: number | null;
  accessTokenExpiresAt: number | null;
  hydrated: boolean;
  setSession: (session: AuthSession) => void;
  updateUser: (patch: Partial<AuthUser>) => void;
  updateTenant: (patch: Partial<AuthTenant>) => void;
  clearSession: () => void;
  setHydrated: (value: boolean) => void;
}

type PersistedAuthState = Pick<
  AuthState,
  | 'user'
  | 'tenant'
  | 'accessToken'
  | 'refreshToken'
  | 'sessionId'
  | 'sessionExpiresAt'
  | 'accessTokenExpiresAt'
>;

function mergeAuthState(persisted: unknown, current: AuthState): AuthState {
  const saved = (persisted ?? {}) as Partial<PersistedAuthState>;

  // Never let a late rehydration wipe an in-memory session (e.g. user just logged in).
  return {
    ...current,
    user: current.user ?? saved.user ?? null,
    tenant: current.tenant ?? saved.tenant ?? null,
    accessToken: current.accessToken ?? saved.accessToken ?? null,
    refreshToken: current.refreshToken ?? saved.refreshToken ?? null,
    sessionId: current.sessionId ?? saved.sessionId ?? null,
    sessionExpiresAt:
      current.sessionExpiresAt ?? saved.sessionExpiresAt ?? null,
    accessTokenExpiresAt:
      current.accessTokenExpiresAt ?? saved.accessTokenExpiresAt ?? null,
    hydrated: true,
  };
}

function createAuthStore() {
  const persistOptions: PersistOptions<AuthState, PersistedAuthState> = {
    name: 'saas-auth',
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => ({
      user: state.user,
      tenant: state.tenant,
      accessToken: state.accessToken,
      refreshToken: state.refreshToken,
      sessionId: state.sessionId,
      sessionExpiresAt: state.sessionExpiresAt,
      accessTokenExpiresAt: state.accessTokenExpiresAt,
    }),
    merge: mergeAuthState,
    onRehydrateStorage: () => (state) => {
      if (state?.sessionExpiresAt && Date.now() >= state.sessionExpiresAt) {
        state.clearSession();
      }
      state?.setHydrated(true);
    },
  };

  return create<AuthState>()(
    persist(
      (set) => ({
        user: null,
        tenant: null,
        accessToken: null,
        refreshToken: null,
        sessionId: null,
        sessionExpiresAt: null,
        accessTokenExpiresAt: null,
        hydrated: false,
        setSession: (session) => {
          const now = Date.now();
          set({
            user: session.user,
            tenant: session.tenant,
            accessToken: session.accessToken,
            refreshToken: session.refreshToken || null,
            sessionId: session.sessionId,
            sessionExpiresAt: now + SESSION_TTL_MS,
            accessTokenExpiresAt: now + session.expiresIn * 1000,
            hydrated: true,
          });
        },
        updateUser: (patch) =>
          set((state) => {
            if (!state.user) {
              return state;
            }
            return {
              user: {
                ...state.user,
                ...patch,
                uiPreferences: patch.uiPreferences ?? state.user.uiPreferences,
              },
            };
          }),
        updateTenant: (patch) =>
          set((state) => {
            if (!state.tenant) {
              return state;
            }
            return {
              tenant: {
                ...state.tenant,
                ...patch,
              },
            };
          }),
        clearSession: () =>
          set({
            user: null,
            tenant: null,
            accessToken: null,
            refreshToken: null,
            sessionId: null,
            sessionExpiresAt: null,
            accessTokenExpiresAt: null,
          }),
        setHydrated: (value) => set({ hydrated: value }),
      }),
      persistOptions,
    ),
  );
}

type AuthStore = ReturnType<typeof createAuthStore>;

const globalForAuth = globalThis as typeof globalThis & {
  __saasAuthStore?: AuthStore;
};

export const useAuthStore = globalForAuth.__saasAuthStore ?? createAuthStore();

if (process.env['NODE_ENV'] !== 'production') {
  globalForAuth.__saasAuthStore = useAuthStore;
}

export function getAccessToken(): string | null {
  return useAuthStore.getState().accessToken;
}

export function getRefreshToken(): string | null {
  return useAuthStore.getState().refreshToken;
}

export function getTenantSlug(): string | null {
  return useAuthStore.getState().tenant?.slug ?? null;
}

export function isSessionExpired(): boolean {
  const { sessionExpiresAt } = useAuthStore.getState();
  return sessionExpiresAt !== null && Date.now() >= sessionExpiresAt;
}

export function hasAuthSession(): boolean {
  const { accessToken, user } = useAuthStore.getState();
  if (!accessToken || !user) {
    return false;
  }
  return !isSessionExpired();
}

const AUTH_STORAGE_KEY = 'saas-auth';

/** Belt-and-suspenders write so navigation never outruns persist rehydration. */
export function syncAuthToStorage(): void {
  if (typeof window === 'undefined') {
    return;
  }

  const {
    user,
    tenant,
    accessToken,
    refreshToken,
    sessionId,
    sessionExpiresAt,
    accessTokenExpiresAt,
  } = useAuthStore.getState();

  if (!accessToken || !user) {
    return;
  }

  const payload = {
    state: {
      user,
      tenant,
      accessToken,
      refreshToken,
      sessionId,
      sessionExpiresAt,
      accessTokenExpiresAt,
    },
    version: 0,
  };

  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
}

export function waitForAuthHydration(): Promise<void> {
  if (useAuthStore.getState().hydrated) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const unsubscribe = useAuthStore.subscribe((state) => {
      if (state.hydrated) {
        unsubscribe();
        resolve();
      }
    });
  });
}
