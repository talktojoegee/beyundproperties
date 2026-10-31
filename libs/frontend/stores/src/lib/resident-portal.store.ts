import { TenantPortalResidentDto, TenantPortalWorkspaceDto } from '@saas/types';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface ResidentPortalState {
  accessToken: string | null;
  expiresAt: number | null;
  workspace: TenantPortalWorkspaceDto | null;
  resident: TenantPortalResidentDto | null;
  hydrated: boolean;
  setSession: (input: {
    accessToken: string;
    expiresIn: number;
    workspace: TenantPortalWorkspaceDto;
    resident: TenantPortalResidentDto;
  }) => void;
  updateResident: (resident: TenantPortalResidentDto) => void;
  clearSession: () => void;
  setHydrated: (value: boolean) => void;
}

export const useResidentPortalStore = create<ResidentPortalState>()(
  persist(
    (set) => ({
      accessToken: null,
      expiresAt: null,
      workspace: null,
      resident: null,
      hydrated: false,
      setSession: ({ accessToken, expiresIn, workspace, resident }) =>
        set({
          accessToken,
          expiresAt: Date.now() + expiresIn * 1000,
          workspace,
          resident,
          hydrated: true,
        }),
      updateResident: (resident) => set({ resident }),
      clearSession: () =>
        set({
          accessToken: null,
          expiresAt: null,
          workspace: null,
          resident: null,
        }),
      setHydrated: (value) => set({ hydrated: value }),
    }),
    {
      name: 'saas-resident-portal',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        expiresAt: state.expiresAt,
        workspace: state.workspace,
        resident: state.resident,
      }),
      onRehydrateStorage: () => (state) => {
        const store = state ?? useResidentPortalStore.getState();
        if (store.expiresAt && Date.now() >= store.expiresAt) {
          store.clearSession();
        }
        useResidentPortalStore.getState().setHydrated(true);
      },
    },
  ),
);

export function getResidentPortalToken(): string | null {
  const { accessToken, expiresAt } = useResidentPortalStore.getState();
  if (!accessToken || !expiresAt || Date.now() >= expiresAt) {
    return null;
  }
  return accessToken;
}

export function hasResidentPortalSession(): boolean {
  return Boolean(getResidentPortalToken());
}

if (typeof window !== 'undefined') {
  void useResidentPortalStore.persist.rehydrate();
  useResidentPortalStore.persist.onFinishHydration(() => {
    const state = useResidentPortalStore.getState();
    if (state.expiresAt && Date.now() >= state.expiresAt) {
      state.clearSession();
    }
    state.setHydrated(true);
  });
}
