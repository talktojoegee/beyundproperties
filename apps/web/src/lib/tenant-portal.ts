'use client';

import { ApiClient, ApiError, getApiBaseUrl } from '@saas/api-client';
import {
  getResidentPortalToken,
  hasResidentPortalSession,
  useResidentPortalStore,
} from '@saas/stores';
import {
  LeasePaymentDto,
  TenantPortalAuthDto,
  TenantPortalCalendarEventDto,
  TenantPortalDocumentFileDto,
  TenantPortalDocumentPageDto,
  TenantPortalHomeDto,
  TenantPortalInvoiceDetailDto,
  TenantPortalInvoicePageDto,
  TenantPortalInvoicePayDto,
  MaintenanceScheduleDto,
  TenantPortalMaintenanceDetailDto,
  TenantPortalMaintenanceDto,
  TenantPortalMaintenancePageDto,
  TenantPortalPaymentPageDto,
  TenantPortalLeaseDto,
} from '@saas/types';
import {
  TenantPortalChangePasswordInput,
  TenantPortalLoginInput,
  TenantPortalMaintenanceRequestInput,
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
  const token = useResidentPortalStore.getState().accessToken;
  const leave = () => {
    useResidentPortalStore.getState().clearSession();
    if (typeof window !== 'undefined') {
      window.location.href = workspace
        ? `/portal/login?company=${encodeURIComponent(workspace)}`
        : '/portal/login';
    }
  };
  if (!token) {
    leave();
    return;
  }
  void getPortalApiClient()
    .post('/tenant-portal/auth/logout', {})
    .catch(() => undefined)
    .finally(leave);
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

export function useTenantPortalCalendar() {
  return useQuery({
    queryKey: ['tenant-portal', 'calendar'],
    queryFn: () =>
      getPortalApiClient().get<TenantPortalCalendarEventDto[]>(
        '/tenant-portal/calendar',
      ),
    enabled: hasResidentPortalSession(),
  });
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

export type PortalListParams = {
  page: number;
  pageSize: number;
  debouncedQuery: string;
  from: string;
  to: string;
  status: string;
};

function portalListPath(path: string, params: PortalListParams) {
  const search = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.debouncedQuery) search.set('search', params.debouncedQuery);
  if (params.from) search.set('from', params.from);
  if (params.to) search.set('to', params.to);
  if (params.status) search.set('status', params.status);
  return `${path}?${search.toString()}`;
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

export function useTenantPortalPaymentPage(params: PortalListParams) {
  return useQuery({
    queryKey: ['tenant-portal', 'payment-page', params],
    queryFn: () =>
      getPortalApiClient().get<TenantPortalPaymentPageDto>(
        portalListPath('/tenant-portal/payments', params),
      ),
    enabled: hasResidentPortalSession(),
  });
}

export function useTenantPortalInvoicePage(params: PortalListParams) {
  return useQuery({
    queryKey: ['tenant-portal', 'invoice-page', params],
    queryFn: () =>
      getPortalApiClient().get<TenantPortalInvoicePageDto>(
        portalListPath('/tenant-portal/invoices', params),
      ),
    enabled: hasResidentPortalSession(),
  });
}

export function useTenantPortalMaintenancePage(params: PortalListParams) {
  return useQuery({
    queryKey: ['tenant-portal', 'maintenance-page', params],
    queryFn: () =>
      getPortalApiClient().get<TenantPortalMaintenancePageDto>(
        portalListPath('/tenant-portal/maintenance', params),
      ),
    enabled: hasResidentPortalSession(),
  });
}

export function useTenantPortalPaymentReceipt() {
  return useMutation({
    mutationFn: (paymentId: string) =>
      getPortalApiClient().get<TenantPortalDocumentFileDto>(
        `/tenant-portal/payments/${paymentId}/receipt`,
      ),
  });
}

export function useTenantPortalInvoiceFile() {
  return useMutation({
    mutationFn: (invoiceId: string) =>
      getPortalApiClient().get<TenantPortalDocumentFileDto>(
        `/tenant-portal/invoices/${invoiceId}/file`,
      ),
  });
}

export function useTenantPortalInvoice(invoiceId: string) {
  return useQuery({
    queryKey: ['tenant-portal', 'invoice', invoiceId],
    queryFn: () =>
      getPortalApiClient().get<TenantPortalInvoiceDetailDto>(
        `/tenant-portal/invoices/${encodeURIComponent(invoiceId)}`,
      ),
    enabled: hasResidentPortalSession() && Boolean(invoiceId),
  });
}

export function useStartPortalInvoicePayment(invoiceId: string) {
  return useMutation({
    mutationFn: () =>
      getPortalApiClient().post<TenantPortalInvoicePayDto>(
        `/tenant-portal/invoices/${encodeURIComponent(invoiceId)}/pay`,
        {},
      ),
  });
}

export function useConfirmPortalInvoicePayment(invoiceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reference: string) =>
      getPortalApiClient().post<TenantPortalInvoiceDetailDto>(
        `/tenant-portal/invoices/${encodeURIComponent(invoiceId)}/pay/confirm`,
        { reference },
      ),
    onSuccess: (detail) => {
      queryClient.setQueryData(['tenant-portal', 'invoice', invoiceId], detail);
      queryClient.invalidateQueries({
        queryKey: ['tenant-portal', 'invoice-page'],
      });
      queryClient.invalidateQueries({
        queryKey: ['tenant-portal', 'payment-page'],
      });
      queryClient.invalidateQueries({ queryKey: ['tenant-portal', 'home'] });
      queryClient.invalidateQueries({
        queryKey: ['tenant-portal', 'calendar'],
      });
    },
  });
}

export function useTenantPortalMaintenanceSchedules() {
  return useQuery({
    queryKey: ['tenant-portal', 'maintenance-schedules'],
    queryFn: () =>
      getPortalApiClient().get<MaintenanceScheduleDto[]>(
        '/tenant-portal/maintenance/schedules',
      ),
    enabled: hasResidentPortalSession(),
  });
}

export function useTenantPortalMaintenanceThread(requestId: string) {
  return useQuery({
    queryKey: ['tenant-portal', 'maintenance', requestId],
    queryFn: () =>
      getPortalApiClient().get<TenantPortalMaintenanceDetailDto>(
        `/tenant-portal/maintenance/${requestId}`,
      ),
    enabled: hasResidentPortalSession() && Boolean(requestId),
    refetchInterval: 8000,
  });
}

export function usePostPortalMaintenanceMessage(requestId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      getPortalApiClient().post<TenantPortalMaintenanceDetailDto>(
        `/tenant-portal/maintenance/${requestId}/messages`,
        { body },
      ),
    onSuccess: (detail) => {
      queryClient.setQueryData(
        ['tenant-portal', 'maintenance', requestId],
        detail,
      );
    },
  });
}

export function useCreatePortalMaintenance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TenantPortalMaintenanceRequestInput) =>
      getPortalApiClient().post<TenantPortalMaintenanceDto>(
        '/tenant-portal/maintenance',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['tenant-portal', 'maintenance-page'],
      });
      queryClient.invalidateQueries({
        queryKey: ['tenant-portal', 'calendar'],
      });
    },
  });
}

export function useTenantPortalDocumentPage(params: PortalListParams) {
  return useQuery({
    queryKey: ['tenant-portal', 'document-page', params],
    queryFn: () =>
      getPortalApiClient().get<TenantPortalDocumentPageDto>(
        portalListPath('/tenant-portal/documents', params),
      ),
    enabled: hasResidentPortalSession(),
  });
}

export function useTenantPortalDocumentFile() {
  return useMutation({
    mutationFn: (id: string) =>
      getPortalApiClient().get<TenantPortalDocumentFileDto>(
        `/tenant-portal/documents/${id}`,
      ),
  });
}

export function useChangePortalPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TenantPortalChangePasswordInput) =>
      getPortalApiClient().post<{ success: boolean }>(
        '/tenant-portal/password',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['tenant-portal', 'calendar'],
      });
    },
  });
}

export { ApiError };
