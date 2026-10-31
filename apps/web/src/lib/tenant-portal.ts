'use client';

import { ApiClient, ApiError, getApiBaseUrl } from '@saas/api-client';
import {
  getResidentPortalToken,
  hasResidentPortalSession,
  useResidentPortalStore,
} from '@saas/stores';
import {
  LeasePaymentDto,
  LeaseRenewalRequestDto,
  TenantPortalAuthDto,
  TenantPortalHomeDto,
  TenantPortalLeaseDto,
  TenantPortalResidentDto,
} from '@saas/types';
import {
  TenantPortalChangePasswordInput,
  TenantPortalLoginInput,
  TenantPortalRenewalRequestInput,
  TenantPortalUpdateProfileInput,
} from '@saas/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

let portalClient: ApiClient | null = null;

function handlePortalUnauthorized() {
  if (typeof window === 'undefined') {
    return;
  }
  const workspace = useResidentPortalStore.getState().workspace?.slug;
  useResidentPortalStore.getState().clearSession();
  const next = workspace
    ? `/portal/login?company=${encodeURIComponent(workspace)}&expired=1`
    : '/portal/login?expired=1';
  if (!window.location.pathname.startsWith('/portal/login')) {
    window.location.href = next;
  }
}

export function getPortalApiClient(): ApiClient {
  if (!portalClient) {
    portalClient = new ApiClient({
      baseUrl: getApiBaseUrl(),
      getAccessToken: getResidentPortalToken,
      onUnauthorized: async () => {
        handlePortalUnauthorized();
        return false;
      },
    });
  }
  return portalClient;
}

export async function loginResidentPortal(input: TenantPortalLoginInput) {
  const session = await getPortalApiClient().post<TenantPortalAuthDto>(
    '/tenant-portal/auth/login',
    input,
  );
  useResidentPortalStore.getState().setSession(session);
  return session;
}

export function logoutResidentPortal() {
  const workspace = useResidentPortalStore.getState().workspace?.slug;
  useResidentPortalStore.getState().clearSession();
  if (typeof window !== 'undefined') {
    window.location.href = workspace
      ? `/portal/login?company=${encodeURIComponent(workspace)}`
      : '/portal/login';
  }
}

export function useResidentPortalSession() {
  const hydrated = useResidentPortalStore((state) => state.hydrated);
  const accessToken = useResidentPortalStore((state) => state.accessToken);
  const expiresAt = useResidentPortalStore((state) => state.expiresAt);
  const workspace = useResidentPortalStore((state) => state.workspace);
  const resident = useResidentPortalStore((state) => state.resident);
  const isAuthenticated =
    Boolean(accessToken && workspace && resident) &&
    Boolean(expiresAt && Date.now() < expiresAt);

  return {
    hydrated,
    isAuthenticated,
    workspace,
    resident,
  };
}

export function useTenantPortalHome() {
  return useQuery({
    queryKey: ['tenant-portal', 'home'],
    queryFn: () =>
      getPortalApiClient().get<TenantPortalHomeDto>('/tenant-portal/home'),
    enabled: hasResidentPortalSession(),
  });
}

export function useTenantPortalLeases() {
  return useQuery({
    queryKey: ['tenant-portal', 'leases'],
    queryFn: () =>
      getPortalApiClient().get<TenantPortalLeaseDto[]>('/tenant-portal/leases'),
    enabled: hasResidentPortalSession(),
  });
}

export function useTenantPortalPayments(leaseId?: string | null) {
  return useQuery({
    queryKey: ['tenant-portal', 'payments', leaseId],
    queryFn: () =>
      getPortalApiClient().get<LeasePaymentDto[]>(
        `/tenant-portal/leases/${leaseId}/payments`,
      ),
    enabled: hasResidentPortalSession() && Boolean(leaseId),
  });
}

export function useTenantPortalRenewals() {
  return useQuery({
    queryKey: ['tenant-portal', 'renewals'],
    queryFn: () =>
      getPortalApiClient().get<LeaseRenewalRequestDto[]>(
        '/tenant-portal/renewals',
      ),
    enabled: hasResidentPortalSession(),
  });
}

export function useRequestLeaseRenewal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TenantPortalRenewalRequestInput) =>
      getPortalApiClient().post<LeaseRenewalRequestDto>(
        '/tenant-portal/renewals',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant-portal'] });
    },
  });
}

export function useUpdatePortalProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TenantPortalUpdateProfileInput) =>
      getPortalApiClient().patch<TenantPortalResidentDto>(
        '/tenant-portal/profile',
        input,
      ),
    onSuccess: (resident) => {
      useResidentPortalStore.getState().updateResident(resident);
      queryClient.invalidateQueries({ queryKey: ['tenant-portal', 'home'] });
    },
  });
}

export function useChangePortalPassword() {
  return useMutation({
    mutationFn: (input: TenantPortalChangePasswordInput) =>
      getPortalApiClient().post<{ success: boolean }>(
        '/tenant-portal/password',
        input,
      ),
  });
}

export { ApiError };
