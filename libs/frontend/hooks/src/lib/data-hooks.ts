'use client';

import {
  AddonCatalogItemDto,
  AddonRegistrySnapshotDto,
  AddonSubscriptionDto,
  BillingProviderDto,
  CheckoutSessionDto,
  CrmActivityDto,
  CrmContactDto,
  CrmInventoryAlertDto,
  CrmInventoryStatsDto,
  CrmLocationDto,
  CrmInvoiceDto,
  CrmProductImageDto,
  CrmInvoiceOverviewDto,
  CrmInvoiceStatsDto,
  CrmLeadDto,
  CrmPaymentDto,
  CrmPaymentStatsDto,
  AccountingJournalEntryDto,
  AccountingJournalEntrySummaryDto,
  AccountingAccountDto,
  AccountingOverviewDto,
  AccountingTrialBalanceDto,
  AccountingGeneralLedgerDto,
  AccountingProfitLossDto,
  AccountingBalanceSheetDto,
  AccountingBankAccountDto,
  AccountingBankAccountSummaryDto,
  AccountingBankTransactionDto,
  AccountingUnreconciledLineDto,
  AccountingSettingsDto,
  AccountingPendingPostingDto,
  AccountingPendingPostingsSummaryDto,
  CrmPipelineStageDto,
  CrmProductCategoryDto,
  CrmProductDto,
  CrmStatsDto,
  CrmStockMovementDto,
  HrDepartmentDto,
  HrEmployeeDto,
  HrPublicHolidayDto,
  HrEmployeeDocumentDto,
  HrEmployeeAuditLogDto,
  HrEmployeeMediaListingDto,
  HrEmployeeProfileDto,
  HrEmployeeStatusCountDto,
  HrLeaveApplicationDto,
  HrLeaveTypeDto,
  HrOverviewDto,
  HrPayslipDto,
  LeaveBalanceDto,
  LeaveCalendarItemDto,
  LeaveOverviewDto,
  LeaveTypeSummaryDto,
  MembershipAuthorizationDto,
  PaginatedDto,
  PropertyDetailDto,
  PropertyStatusOptionDto,
  PropertySummaryDto,
  TenantAddonDto,
  TenantSettingsDto,
} from '@saas/types';
import {
  CheckoutInput,
  CreateCrmActivityInput,
  CreateCrmContactInput,
  CreateCrmInvoiceInput,
  CreateCrmLeadInput,
  CreateCrmLocationInput,
  CreateCrmPaymentInput,
  CreateCrmPipelineStageInput,
  CreateCrmProductCategoryInput,
  CreateCrmProductInput,
  CreateCrmStockMovementInput,
  CreatePropertyInput,
  CreateHrDepartmentInput,
  CreateHrPublicHolidayInput,
  CreateHrEmployeeInput,
  ChangePasswordInput,
  CreateLeaveApplicationInput,
  CreateLeaveTypeInput,
  UpdateLeaveApplicationStatusInput,
  UpdateLeaveTypeInput,
  CreatePropertyStatusOptionInput,
  MoveCrmLeadStageInput,
  UpdateCrmActivityInput,
  UpdateCrmContactInput,
  UpdateCrmInvoiceInput,
  UpdateCrmLeadInput,
  UpdateCrmLocationInput,
  UpdateCrmPaymentInput,
  UpdateCrmPipelineStageInput,
  UpdateCrmProductCategoryInput,
  UpdateCrmProductInput,
  UpdatePropertyInput,
  UpdateHrDepartmentInput,
  UpdateHrPublicHolidayInput,
  UpdateHrEmployeeInput,
  UpdatePropertyStatusOptionInput,
  UpdateTenantSettingsInput,
} from '@saas/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@saas/api-client';
import {
  notifyPaymentTransaction,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { getApiClient, useAuth } from '@saas/web-auth';
import { ADDON_SLUGS, READABLE_ADDON_STATUSES } from '@saas/constants';

function useAuthQueryEnabled(extra = true): boolean {
  const { accessToken, hydrated } = useAuth();
  return extra && hydrated && Boolean(accessToken);
}

export function useProperties(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    type?: string;
    city?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.type) searchParams.set('type', params.type);
  if (params?.city) searchParams.set('city', params.city);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['properties', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertySummaryDto>>(
        `/properties${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useNextPropertyCode(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);

  return useQuery({
    queryKey: ['properties', 'next-code'],
    queryFn: () =>
      getApiClient().get<{ propertyCode: string }>('/properties/next-code'),
    enabled: canFetch,
    staleTime: 0,
  });
}

export function useProperty(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));

  return useQuery({
    queryKey: ['property', id],
    queryFn: () => getApiClient().get<PropertyDetailDto>(`/properties/${id}`),
    enabled: canFetch,
  });
}

export function useCreateProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyInput) =>
      getApiClient().post<PropertyDetailDto>('/properties', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

export function useUpdateProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdatePropertyInput }) =>
      getApiClient().patch<PropertyDetailDto>(`/properties/${id}`, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      queryClient.invalidateQueries({ queryKey: ['property', variables.id] });
    },
  });
}

export function useDeleteProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/properties/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

export function usePropertyStatusOptions(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['property-status-options', 'all'],
    queryFn: () =>
      getApiClient().get<PropertyStatusOptionDto[]>(
        '/property-status-options/all',
      ),
    enabled: canFetch,
    staleTime: 60_000,
  });
}

export function usePropertyStatusOptionsPaginated(params?: {
  page?: number;
  limit?: number;
  search?: string;
}) {
  const canFetch = useAuthQueryEnabled(true);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['property-status-options', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyStatusOptionDto>>(
        `/property-status-options${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreatePropertyStatusOption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyStatusOptionInput) =>
      getApiClient().post<PropertyStatusOptionDto>(
        '/property-status-options',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-status-options'] });
    },
  });
}

export function useUpdatePropertyStatusOption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePropertyStatusOptionInput;
    }) =>
      getApiClient().patch<PropertyStatusOptionDto>(
        `/property-status-options/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-status-options'] });
    },
  });
}

export function useDeletePropertyStatusOption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(
        `/property-status-options/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-status-options'] });
    },
  });
}

export function useUploadPropertyImages() {
  return useMutation({
    mutationFn: ({
      propertyId,
      files,
    }: {
      propertyId: string;
      files: File[];
    }) => {
      const formData = new FormData();
      for (const file of files) {
        formData.append('images', file);
      }
      return getApiClient().postForm<PropertyDetailDto['images']>(
        `/properties/${propertyId}/images`,
        formData,
      );
    },
  });
}

export function usePermissions(enabled = true) {
  return useQuery({
    queryKey: ['auth', 'permissions'],
    queryFn: () =>
      getApiClient().get<MembershipAuthorizationDto>('/auth/permissions'),
    staleTime: 60_000,
    enabled,
    retry: (failureCount, error) =>
      error instanceof ApiError && error.status === 401
        ? false
        : failureCount < 2,
  });
}

export function useMarketplaceCatalog(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['marketplace', 'catalog'],
    queryFn: () =>
      getApiClient().get<AddonCatalogItemDto[]>('/marketplace/addons'),
    enabled: canFetch,
  });
}

export function useAddonDetail(slug: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(slug));
  return useQuery({
    queryKey: ['marketplace', 'addon', slug],
    queryFn: () =>
      getApiClient().get<AddonCatalogItemDto>(`/marketplace/addons/${slug}`),
    enabled: canFetch,
  });
}

export function useInstalledAddons(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['marketplace', 'installed'],
    queryFn: () =>
      getApiClient().get<TenantAddonDto[]>('/marketplace/installed'),
    enabled: canFetch,
  });
}

export function useHasAccountingAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasAccounting =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.ACCOUNTING &&
        READABLE_ADDON_STATUSES.has(addon.status),
    ) ?? false;

  return { hasAccounting, isLoading };
}

export function useHasHrAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasHr =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.HR &&
        READABLE_ADDON_STATUSES.has(addon.status),
    ) ?? false;

  return { hasHr, isLoading };
}

export function useHasLeaveAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasLeave =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.LEAVE &&
        READABLE_ADDON_STATUSES.has(addon.status),
    ) ?? false;

  return { hasLeave, isLoading };
}

export function useLeaveOverview(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['leave', 'overview'],
    queryFn: () => getApiClient().get<LeaveOverviewDto>('/leave/overview'),
    enabled: canFetch,
  });
}

export function useLeaveApplications(
  params?: {
    page?: number;
    limit?: number;
    status?: string;
    mine?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.status) searchParams.set('status', params.status);
  if (params?.mine) searchParams.set('mine', 'true');
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['leave', 'applications', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<HrLeaveApplicationDto>>(
        `/leave/applications${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLeaveApprovals(
  params?: { page?: number; limit?: number },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['leave', 'approvals', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<HrLeaveApplicationDto>>(
        `/leave/approvals${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLeaveTypes(enabled = true, includeInactive = false) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['leave', 'types', { includeInactive }],
    queryFn: () =>
      getApiClient().get<HrLeaveTypeDto[]>(
        `/leave/types${includeInactive ? '?includeInactive=true' : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateLeaveType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLeaveTypeInput) =>
      getApiClient().post<HrLeaveTypeDto>('/leave/types', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave'] });
    },
  });
}

export function useUpdateLeaveType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateLeaveTypeInput }) =>
      getApiClient().patch<HrLeaveTypeDto>(`/leave/types/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave'] });
    },
  });
}

export function useLeaveBalances(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['leave', 'balances'],
    queryFn: () => getApiClient().get<LeaveBalanceDto[]>('/leave/balances'),
    enabled: canFetch,
  });
}

export function useLeaveTypeSummaries(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['leave', 'type-summaries'],
    queryFn: () =>
      getApiClient().get<LeaveTypeSummaryDto[]>('/leave/type-summaries'),
    enabled: canFetch,
  });
}

export function useLeaveCalendar(
  params: { month: number; year: number },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams({
    month: String(params.month),
    year: String(params.year),
  });

  return useQuery({
    queryKey: ['leave', 'calendar', params],
    queryFn: () =>
      getApiClient().get<LeaveCalendarItemDto[]>(
        `/leave/calendar?${searchParams.toString()}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateLeaveApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLeaveApplicationInput) =>
      getApiClient().post<HrLeaveApplicationDto>('/leave/applications', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave'] });
    },
  });
}

export function useUpdateLeaveApplicationStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateLeaveApplicationStatusInput;
    }) =>
      getApiClient().patch<HrLeaveApplicationDto>(
        `/leave/applications/${id}/status`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave'] });
    },
  });
}

export function useCancelLeaveApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().patch<HrLeaveApplicationDto>(
        `/leave/applications/${id}/cancel`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave'] });
    },
  });
}

export function useHasPayrollAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasPayroll =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.PAYROLL &&
        READABLE_ADDON_STATUSES.has(addon.status),
    ) ?? false;

  return { hasPayroll, isLoading };
}

export function useHasMediaAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasMedia =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.MEDIA &&
        READABLE_ADDON_STATUSES.has(addon.status),
    ) ?? false;

  return { hasMedia, isLoading };
}

export function usePostCrmInvoiceToLedger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invoiceId: string) =>
      getApiClient().post<AccountingJournalEntryDto>(
        `/accounting/journal/crm/invoices/${invoiceId}/post`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['crm', 'invoices'] });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'postings'],
      });
    },
  });
}

export function usePostCrmPaymentToLedger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (paymentId: string) =>
      getApiClient().post<AccountingJournalEntryDto>(
        `/accounting/journal/crm/payments/${paymentId}/post`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['crm', 'payments'] });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'postings'],
      });
    },
  });
}

export function useAccountingJournalEntries(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    sourceType?: string;
    status?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  if (params?.sourceType) searchParams.set('sourceType', params.sourceType);
  if (params?.status) searchParams.set('status', params.status);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['accounting', 'journal', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<AccountingJournalEntrySummaryDto>>(
        `/accounting/journal${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useAccountingJournalEntry(id: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(id) && enabled);
  return useQuery({
    queryKey: ['accounting', 'journal', id],
    queryFn: () =>
      getApiClient().get<AccountingJournalEntryDto>(
        `/accounting/journal/${id}`,
      ),
    enabled: canFetch,
  });
}

export function useAccountingAccounts(includeInactive = false, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['accounting', 'accounts', { includeInactive }],
    queryFn: () =>
      getApiClient().get<AccountingAccountDto[]>(
        `/accounting/accounts${includeInactive ? '?includeInactive=true' : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useAccountingAccount(id: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(id) && enabled);
  return useQuery({
    queryKey: ['accounting', 'accounts', id],
    queryFn: () =>
      getApiClient().get<AccountingAccountDto>(`/accounting/accounts/${id}`),
    enabled: canFetch,
  });
}

export function useCreateAccountingAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      code: string;
      name: string;
      type: string;
      description?: string;
    }) =>
      getApiClient().post<AccountingAccountDto>('/accounting/accounts', body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'accounts'],
      });
    },
  });
}

export function useUpdateAccountingAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      code?: string;
      name?: string;
      type?: string;
      description?: string;
      isActive?: boolean;
    }) =>
      getApiClient().patch<AccountingAccountDto>(
        `/accounting/accounts/${id}`,
        body,
      ),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'accounts'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'accounts', variables.id],
      });
    },
  });
}

export function useCreateAccountingJournalEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      entryDate: string;
      description: string;
      lines: Array<{
        accountId: string;
        description?: string;
        debit: number;
        credit: number;
      }>;
      status?: 'draft' | 'posted';
    }) =>
      getApiClient().post<AccountingJournalEntryDto>(
        '/accounting/journal',
        body,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'reports'],
      });
    },
  });
}

export function useUpdateAccountingJournalEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      entryDate?: string;
      description?: string;
      lines?: Array<{
        accountId: string;
        description?: string;
        debit: number;
        credit: number;
      }>;
    }) =>
      getApiClient().patch<AccountingJournalEntryDto>(
        `/accounting/journal/${id}`,
        body,
      ),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal', variables.id],
      });
    },
  });
}

export function usePostAccountingJournalEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<AccountingJournalEntryDto>(
        `/accounting/journal/${id}/post`,
        {},
      ),
    onSuccess: async (_, id) => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal', id],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'reports'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'accounts'],
      });
    },
  });
}

export function useVoidAccountingJournalEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      getApiClient().post<AccountingJournalEntryDto>(
        `/accounting/journal/${id}/void`,
        { reason },
      ),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal', variables.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'reports'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'accounts'],
      });
    },
  });
}

export function useAccountingOverview(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['accounting', 'reports', 'overview'],
    queryFn: () =>
      getApiClient().get<AccountingOverviewDto>('/accounting/reports/overview'),
    enabled: canFetch,
  });
}

export function useAccountingTrialBalance(asOf?: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = asOf ? `?asOf=${encodeURIComponent(asOf)}` : '';
  return useQuery({
    queryKey: ['accounting', 'reports', 'trial-balance', asOf],
    queryFn: () =>
      getApiClient().get<AccountingTrialBalanceDto>(
        `/accounting/reports/trial-balance${query}`,
      ),
    enabled: canFetch,
  });
}

export function useAccountingGeneralLedger(
  params?: { accountId?: string; dateFrom?: string; dateTo?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.accountId) searchParams.set('accountId', params.accountId);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['accounting', 'reports', 'general-ledger', params],
    queryFn: () =>
      getApiClient().get<AccountingGeneralLedgerDto>(
        `/accounting/reports/general-ledger${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useAccountingProfitLoss(
  params?: { dateFrom?: string; dateTo?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['accounting', 'reports', 'profit-loss', params],
    queryFn: () =>
      getApiClient().get<AccountingProfitLossDto>(
        `/accounting/reports/profit-loss${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useAccountingBalanceSheet(asOf?: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = asOf ? `?asOf=${encodeURIComponent(asOf)}` : '';
  return useQuery({
    queryKey: ['accounting', 'reports', 'balance-sheet', asOf],
    queryFn: () =>
      getApiClient().get<AccountingBalanceSheetDto>(
        `/accounting/reports/balance-sheet${query}`,
      ),
    enabled: canFetch,
  });
}

export function useAccountingBankAccounts(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['accounting', 'reconciliation', 'bank-accounts'],
    queryFn: () =>
      getApiClient().get<AccountingBankAccountSummaryDto[]>(
        '/accounting/reconciliation/bank-accounts',
      ),
    enabled: canFetch,
  });
}

export function useCreateAccountingBankAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      glAccountId: string;
      name: string;
      accountNumber?: string;
      openingBalance?: number;
    }) =>
      getApiClient().post<AccountingBankAccountDto>(
        '/accounting/reconciliation/bank-accounts',
        body,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'reconciliation'],
      });
    },
  });
}

export function useAccountingBankTransactions(
  params: {
    bankAccountId: string;
    page?: number;
    limit?: number;
    status?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(
    Boolean(params.bankAccountId) && enabled,
  );
  const searchParams = new URLSearchParams();
  searchParams.set('bankAccountId', params.bankAccountId);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.status) searchParams.set('status', params.status);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['accounting', 'reconciliation', 'transactions', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<AccountingBankTransactionDto>>(
        `/accounting/reconciliation/transactions?${query}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateAccountingBankTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      bankAccountId: string;
      transactionDate: string;
      description: string;
      reference?: string;
      type: 'deposit' | 'withdrawal';
      amount: number;
    }) =>
      getApiClient().post<AccountingBankTransactionDto>(
        '/accounting/reconciliation/transactions',
        body,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'reconciliation'],
      });
    },
  });
}

export function useAccountingUnreconciledLines(
  bankAccountId: string,
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(Boolean(bankAccountId) && enabled);
  return useQuery({
    queryKey: ['accounting', 'reconciliation', 'unreconciled', bankAccountId],
    queryFn: () =>
      getApiClient().get<AccountingUnreconciledLineDto[]>(
        `/accounting/reconciliation/bank-accounts/${bankAccountId}/unreconciled-lines`,
      ),
    enabled: canFetch,
  });
}

export function useMatchBankTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      transactionId,
      journalEntryLineId,
    }: {
      transactionId: string;
      journalEntryLineId: string;
    }) =>
      getApiClient().post<AccountingBankTransactionDto>(
        `/accounting/reconciliation/transactions/${transactionId}/match`,
        { journalEntryLineId },
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'reconciliation'],
      });
    },
  });
}

export function useUnmatchBankTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (transactionId: string) =>
      getApiClient().post<AccountingBankTransactionDto>(
        `/accounting/reconciliation/transactions/${transactionId}/unmatch`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'reconciliation'],
      });
    },
  });
}

export function useAccountingSettings(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['accounting', 'settings'],
    queryFn: () =>
      getApiClient().get<AccountingSettingsDto>('/accounting/settings'),
    enabled: canFetch,
  });
}

export function useUpdateAccountingSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<AccountingSettingsDto>) =>
      getApiClient().patch<AccountingSettingsDto>('/accounting/settings', body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'settings'],
      });
    },
  });
}

export function useAccountingPendingPostings(
  params?: {
    page?: number;
    limit?: number;
    sourceType?: 'crm_invoice' | 'crm_payment';
    search?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.sourceType) searchParams.set('sourceType', params.sourceType);
  if (params?.search) searchParams.set('search', params.search);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['accounting', 'postings', 'pending', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<AccountingPendingPostingDto>>(
        `/accounting/postings/pending${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useAccountingPendingPostingsSummary(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['accounting', 'postings', 'summary'],
    queryFn: () =>
      getApiClient().get<AccountingPendingPostingsSummaryDto>(
        '/accounting/postings/summary',
      ),
    enabled: canFetch,
  });
}

export function useMarketplaceRegistry(enabled = true) {
  return useQuery({
    queryKey: ['marketplace', 'registry'],
    queryFn: () =>
      getApiClient().get<AddonRegistrySnapshotDto>('/marketplace/registry'),
    staleTime: 30_000,
    enabled,
  });
}

export function useBillingProviders() {
  return useQuery({
    queryKey: ['billing', 'providers'],
    queryFn: () =>
      getApiClient().get<BillingProviderDto[]>('/billing/providers'),
  });
}

export function useSubscriptions() {
  return useQuery({
    queryKey: ['billing', 'subscriptions'],
    queryFn: () =>
      getApiClient().get<AddonSubscriptionDto[]>('/billing/subscriptions'),
  });
}

export function useInstallAddon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) =>
      getApiClient().post(`/marketplace/addons/${slug}/install`, {}),
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ['marketplace'] });
      await queryClient.refetchQueries({ queryKey: ['auth', 'permissions'] });
    },
  });
}

export function useActivateAddon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) =>
      getApiClient().post(`/marketplace/addons/${slug}/activate`),
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ['marketplace'] });
      await queryClient.refetchQueries({ queryKey: ['auth', 'permissions'] });
    },
  });
}

export function useCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      input: CheckoutInput & {
        successUrl?: string;
        cancelUrl?: string;
      },
    ) => {
      const origin =
        typeof window !== 'undefined' ? window.location.origin : '';
      const successUrl =
        input.successUrl ??
        `${origin}/dashboard/marketplace?checkout=success&addon=${input.addonSlug}`;
      const cancelUrl =
        input.cancelUrl ??
        `${origin}/dashboard/marketplace?checkout=cancelled&addon=${input.addonSlug}`;

      const payload: CheckoutInput & {
        successUrl?: string;
        cancelUrl?: string;
      } = {
        addonSlug: input.addonSlug,
        successUrl,
        cancelUrl,
      };

      if (input.provider) {
        payload.provider = input.provider;
      }

      return getApiClient().post<CheckoutSessionDto>(
        '/billing/checkout',
        payload,
      );
    },
    onSuccess: (session) => {
      queryClient.invalidateQueries({ queryKey: ['billing'] });
      if (typeof window !== 'undefined' && session.url) {
        window.location.href = session.url;
      }
    },
  });
}

export function useCancelSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (addonSlug: string) =>
      getApiClient().post(`/billing/subscriptions/${addonSlug}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace'] });
    },
  });
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function emptyTenantSettings(): TenantSettingsDto {
  return {
    name: '',
    slug: '',
    branding: {},
    profile: {},
    seo: { allowIndexing: true },
    payments: { enabled: false, hasSecretKey: false },
  };
}

function normalizeTenantSettings(raw: unknown): TenantSettingsDto {
  if (!raw || typeof raw !== 'object') {
    return emptyTenantSettings();
  }

  const obj = raw as Record<string, unknown>;

  if ('settings' in obj && !('branding' in obj) && !('profile' in obj)) {
    const config = asRecord(obj.settings);
    return {
      ...emptyTenantSettings(),
      profile: {
        legalName: asOptionalString(asRecord(config.profile).legalName),
        supportEmail: asOptionalString(asRecord(config.profile).supportEmail),
        supportPhone: asOptionalString(asRecord(config.profile).supportPhone),
        websiteUrl: asOptionalString(asRecord(config.profile).websiteUrl),
        address: asOptionalString(asRecord(config.profile).address),
        timezone: asOptionalString(asRecord(config.profile).timezone),
      },
      seo: {
        metaTitle: asOptionalString(asRecord(config.seo).metaTitle),
        metaDescription: asOptionalString(asRecord(config.seo).metaDescription),
        keywords: asOptionalString(asRecord(config.seo).keywords),
        ogImageUrl: asOptionalString(asRecord(config.seo).ogImageUrl),
        allowIndexing:
          typeof asRecord(config.seo).allowIndexing === 'boolean'
            ? (asRecord(config.seo).allowIndexing as boolean)
            : true,
      },
    };
  }

  const branding = asRecord(obj.branding);
  const profile = asRecord(obj.profile);
  const seo = asRecord(obj.seo);
  const payments = asRecord(obj.payments);

  return {
    name: asOptionalString(obj.name) ?? '',
    slug: asOptionalString(obj.slug) ?? '',
    branding: {
      tagline: asOptionalString(branding.tagline),
      primaryColor: asOptionalString(branding.primaryColor),
      logoUrl: asOptionalString(branding.logoUrl),
      faviconUrl: asOptionalString(branding.faviconUrl),
    },
    profile: {
      legalName: asOptionalString(profile.legalName),
      supportEmail: asOptionalString(profile.supportEmail),
      supportPhone: asOptionalString(profile.supportPhone),
      websiteUrl: asOptionalString(profile.websiteUrl),
      address: asOptionalString(profile.address),
      timezone: asOptionalString(profile.timezone),
    },
    seo: {
      metaTitle: asOptionalString(seo.metaTitle),
      metaDescription: asOptionalString(seo.metaDescription),
      keywords: asOptionalString(seo.keywords),
      ogImageUrl: asOptionalString(seo.ogImageUrl),
      allowIndexing:
        typeof seo.allowIndexing === 'boolean' ? seo.allowIndexing : true,
    },
    payments: {
      enabled: typeof payments.enabled === 'boolean' ? payments.enabled : false,
      paystackPublicKey: asOptionalString(payments.paystackPublicKey),
      hasSecretKey:
        typeof payments.hasSecretKey === 'boolean'
          ? payments.hasSecretKey
          : false,
    },
  };
}

export function useTenantSettings(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);

  return useQuery({
    queryKey: ['tenant', 'settings'],
    queryFn: async () => {
      const settings = await getApiClient().get<unknown>('/tenant/settings');
      const normalized = normalizeTenantSettings(settings);

      if (!normalized.name) {
        try {
          const tenant = await getApiClient().get<{
            name?: string;
            slug?: string;
            branding?: unknown;
          }>('/tenant');

          normalized.name = tenant.name ?? normalized.name;
          normalized.slug = tenant.slug ?? normalized.slug;

          if (!normalized.branding.tagline && !normalized.branding.logoUrl) {
            const branding = asRecord(tenant.branding);
            normalized.branding = {
              tagline: asOptionalString(branding.tagline),
              primaryColor: asOptionalString(branding.primaryColor),
              logoUrl: asOptionalString(branding.logoUrl),
              faviconUrl: asOptionalString(branding.faviconUrl),
            };
          }
        } catch {
          // Keep normalized settings when tenant lookup is unavailable.
        }
      }

      return normalized;
    },
    enabled: canFetch,
  });
}

export function useUpdateTenantSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateTenantSettingsInput) => {
      const updated = await getApiClient().patch<unknown>(
        '/tenant/settings',
        input,
      );
      return normalizeTenantSettings(updated);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant', 'settings'] });
    },
  });
}

export function useCrmStats(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['crm', 'stats'],
    queryFn: () => getApiClient().get<CrmStatsDto>('/crm/stats'),
    enabled: canFetch,
  });
}

export function useCrmPipelineStages(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['crm', 'pipeline-stages', 'all'],
    queryFn: () =>
      getApiClient().get<CrmPipelineStageDto[]>('/crm/pipeline-stages/all'),
    enabled: canFetch,
    staleTime: 60_000,
  });
}

export function useCrmPipelineStagesPaginated(params?: {
  page?: number;
  limit?: number;
  search?: string;
}) {
  const canFetch = useAuthQueryEnabled(true);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'pipeline-stages', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmPipelineStageDto>>(
        `/crm/pipeline-stages${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateCrmPipelineStage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCrmPipelineStageInput) =>
      getApiClient().post<CrmPipelineStageDto>('/crm/pipeline-stages', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'pipeline-stages'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

export function useUpdateCrmPipelineStage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateCrmPipelineStageInput;
    }) =>
      getApiClient().patch<CrmPipelineStageDto>(
        `/crm/pipeline-stages/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'pipeline-stages'] });
    },
  });
}

export function useDeleteCrmPipelineStage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/crm/pipeline-stages/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'pipeline-stages'] });
    },
  });
}

export function useCrmContacts(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.type) searchParams.set('type', params.type);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'contacts', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmContactDto>>(
        `/crm/contacts${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCrmContact(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));
  return useQuery({
    queryKey: ['crm', 'contact', id],
    queryFn: () => getApiClient().get<CrmContactDto>(`/crm/contacts/${id}`),
    enabled: canFetch,
  });
}

export function useCreateCrmContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCrmContactInput) =>
      getApiClient().post<CrmContactDto>('/crm/contacts', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

export function useUpdateCrmContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCrmContactInput }) =>
      getApiClient().patch<CrmContactDto>(`/crm/contacts/${id}`, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
      queryClient.invalidateQueries({
        queryKey: ['crm', 'contact', variables.id],
      });
    },
  });
}

export function useDeleteCrmContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/crm/contacts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

export function useCrmLeads(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    stageId?: string;
    source?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.stageId) searchParams.set('stageId', params.stageId);
  if (params?.source) searchParams.set('source', params.source);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'leads', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmLeadDto>>(
        `/crm/leads${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCrmLead(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));
  return useQuery({
    queryKey: ['crm', 'lead', id],
    queryFn: () => getApiClient().get<CrmLeadDto>(`/crm/leads/${id}`),
    enabled: canFetch,
  });
}

export function useCrmPipelineBoard(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['crm', 'leads', 'pipeline'],
    queryFn: () =>
      getApiClient().get<
        Array<{
          stage: {
            id: string;
            slug: string;
            label: string;
            color: string;
            sortOrder: number;
            isWon: boolean;
            isLost: boolean;
          };
          leads: CrmLeadDto[];
        }>
      >('/crm/leads/pipeline'),
    enabled: canFetch,
  });
}

export function useCreateCrmLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCrmLeadInput) =>
      getApiClient().post<CrmLeadDto>('/crm/leads', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

export function useUpdateCrmLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCrmLeadInput }) =>
      getApiClient().patch<CrmLeadDto>(`/crm/leads/${id}`, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'leads'] });
      queryClient.invalidateQueries({
        queryKey: ['crm', 'lead', variables.id],
      });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

export function useMoveCrmLeadStage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: MoveCrmLeadStageInput }) =>
      getApiClient().patch<CrmLeadDto>(`/crm/leads/${id}/stage`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

export function useDeleteCrmLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/crm/leads/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

export function useCrmActivities(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    leadId?: string;
    contactId?: string;
    type?: string;
    linkedTo?: 'lead' | 'contact';
    dateFrom?: string;
    dateTo?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.leadId) searchParams.set('leadId', params.leadId);
  if (params?.contactId) searchParams.set('contactId', params.contactId);
  if (params?.type) searchParams.set('type', params.type);
  if (params?.linkedTo) searchParams.set('linkedTo', params.linkedTo);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'activities', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmActivityDto>>(
        `/crm/activities${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateCrmActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCrmActivityInput) =>
      getApiClient().post<CrmActivityDto>('/crm/activities', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'activities'] });
    },
  });
}

export function useUpdateCrmActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateCrmActivityInput;
    }) => getApiClient().patch<CrmActivityDto>(`/crm/activities/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'activities'] });
    },
  });
}

export function useDeleteCrmActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/crm/activities/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'activities'] });
    },
  });
}

export function useCrmInvoices(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    leadId?: string;
    dateFrom?: string;
    dateTo?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.leadId) searchParams.set('leadId', params.leadId);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'invoices', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmInvoiceDto>>(
        `/crm/invoices${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCrmInvoice(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));
  return useQuery({
    queryKey: ['crm', 'invoice', id],
    queryFn: () => getApiClient().get<CrmInvoiceDto>(`/crm/invoices/${id}`),
    enabled: canFetch,
  });
}

export function useCrmInvoiceStats(
  params?: { dateFrom?: string; dateTo?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'invoices', 'stats', params],
    queryFn: () =>
      getApiClient().get<CrmInvoiceStatsDto>(
        `/crm/invoices/stats${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCrmInvoiceOverview(
  params?: {
    dateFrom?: string;
    dateTo?: string;
    status?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  if (params?.status) searchParams.set('status', params.status);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'invoices', 'overview', params],
    queryFn: () =>
      getApiClient().get<CrmInvoiceOverviewDto>(
        `/crm/invoices/overview${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useNextCrmInvoiceNumber(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['crm', 'invoices', 'next-number'],
    queryFn: () =>
      getApiClient().get<{ invoiceNumber: string }>(
        '/crm/invoices/next-number',
      ),
    enabled: canFetch,
    staleTime: 0,
  });
}

export function useCreateCrmInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCrmInvoiceInput) =>
      getApiClient().post<CrmInvoiceDto>('/crm/invoices', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'invoices'] });
    },
  });
}

export function useUpdateCrmInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCrmInvoiceInput }) =>
      getApiClient().patch<CrmInvoiceDto>(`/crm/invoices/${id}`, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'invoices'] });
      queryClient.invalidateQueries({
        queryKey: ['crm', 'invoice', variables.id],
      });
    },
  });
}

export function useDeleteCrmInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/crm/invoices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'invoices'] });
    },
  });
}

export function useSendCrmInvoiceEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input?: { email?: string } }) =>
      getApiClient().post<{ message: string; email: string }>(
        `/crm/invoices/${id}/send`,
        input ?? {},
      ),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'invoices'] });
      queryClient.invalidateQueries({
        queryKey: ['crm', 'invoice', variables.id],
      });
      notifyTransactionSuccess(
        'Invoice sent',
        `The invoice was emailed to ${data.email}.`,
      );
    },
    onError: (error) => {
      notifyTransactionError(
        'Could not send invoice',
        error instanceof ApiError
          ? error.message
          : 'The invoice email could not be sent.',
      );
    },
  });
}

export async function downloadCrmInvoicePdf(invoiceId: string) {
  try {
    const data = await getApiClient().get<{
      pdf: string;
      filename: string;
      contentType: string;
    }>(`/crm/invoices/pdf/${invoiceId}`);
    const binary = atob(data.pdf);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    const blob = new Blob([bytes], {
      type: data.contentType || 'application/pdf',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = data.filename;
    anchor.click();
    URL.revokeObjectURL(url);
    notifyTransactionSuccess(
      'Invoice downloaded',
      'Your invoice PDF has been saved.',
    );
  } catch (error) {
    notifyTransactionError(
      'Invoice download failed',
      error instanceof ApiError
        ? error.message
        : 'Could not download the invoice PDF. Please try again.',
    );
    throw error;
  }
}

export async function downloadCrmPaymentReceipt(paymentId: string) {
  try {
    const data = await getApiClient().get<{ html: string; filename: string }>(
      `/crm/payments/${paymentId}/receipt`,
    );
    const blob = new Blob([data.html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = data.filename;
    anchor.click();
    URL.revokeObjectURL(url);
    notifyTransactionSuccess(
      'Receipt downloaded',
      'Your payment receipt has been saved.',
    );
  } catch (error) {
    notifyTransactionError(
      'Receipt download failed',
      error instanceof ApiError
        ? error.message
        : 'Could not download the receipt. Please try again.',
    );
    throw error;
  }
}

export function useCrmPayments(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    invoiceId?: string;
    dateFrom?: string;
    dateTo?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.invoiceId) searchParams.set('invoiceId', params.invoiceId);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'payments', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmPaymentDto>>(
        `/crm/payments${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCrmPaymentStats(
  params?: { dateFrom?: string; dateTo?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'payments', 'stats', params],
    queryFn: () =>
      getApiClient().get<CrmPaymentStatsDto>(
        `/crm/payments/stats${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateCrmPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCrmPaymentInput) =>
      getApiClient().post<CrmPaymentDto>('/crm/payments', input),
    onSuccess: (data, input) => {
      notifyPaymentTransaction({
        status: data.status,
        amount: data.amount,
        reference: data.reference,
        action: 'created',
      });
      queryClient.invalidateQueries({ queryKey: ['crm', 'payments'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'invoices'] });
      if (input.invoiceId) {
        queryClient.invalidateQueries({
          queryKey: ['crm', 'invoice', input.invoiceId],
        });
      }
    },
    onError: (error) => {
      notifyTransactionError(
        'Transaction failed',
        error instanceof ApiError
          ? error.message
          : 'Could not record this payment.',
      );
    },
  });
}

export function useUpdateCrmPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCrmPaymentInput }) =>
      getApiClient().patch<CrmPaymentDto>(`/crm/payments/${id}`, input),
    onSuccess: (data) => {
      notifyPaymentTransaction({
        status: data.status,
        amount: data.amount,
        reference: data.reference,
        action: 'updated',
      });
      queryClient.invalidateQueries({ queryKey: ['crm', 'payments'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'invoices'] });
      if (data.invoiceId) {
        queryClient.invalidateQueries({
          queryKey: ['crm', 'invoice', data.invoiceId],
        });
      }
    },
    onError: (error) => {
      notifyTransactionError(
        'Transaction update failed',
        error instanceof ApiError
          ? error.message
          : 'Could not update this payment.',
      );
    },
  });
}

export function useDeleteCrmPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payment: {
      id: string;
      amount: string;
      reference?: string | null;
    }) =>
      getApiClient().delete<{ message: string }>(`/crm/payments/${payment.id}`),
    onSuccess: (_, payment) => {
      notifyPaymentTransaction({
        status: 'completed',
        amount: payment.amount,
        reference: payment.reference,
        action: 'deleted',
      });
      queryClient.invalidateQueries({ queryKey: ['crm', 'payments'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'invoices'] });
    },
    onError: (error) => {
      notifyTransactionError(
        'Could not delete payment',
        error instanceof ApiError
          ? error.message
          : 'The payment record could not be removed.',
      );
    },
  });
}

export function useCrmInventoryStats(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['crm', 'inventory', 'stats'],
    queryFn: () =>
      getApiClient().get<CrmInventoryStatsDto>('/crm/inventory/stats'),
    enabled: canFetch,
  });
}

export function useCrmProducts(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
    categoryId?: string;
    lowStock?: boolean;
    isActive?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.type) searchParams.set('type', params.type);
  if (params?.categoryId) searchParams.set('categoryId', params.categoryId);
  if (params?.lowStock !== undefined) {
    searchParams.set('lowStock', String(params.lowStock));
  }
  if (params?.isActive !== undefined) {
    searchParams.set('isActive', String(params.isActive));
  }
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'inventory', 'products', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmProductDto>>(
        `/crm/inventory/products${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCrmProduct(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));
  return useQuery({
    queryKey: ['crm', 'inventory', 'product', id],
    queryFn: () =>
      getApiClient().get<CrmProductDto>(`/crm/inventory/products/${id}`),
    enabled: canFetch,
  });
}

export function useCreateCrmProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCrmProductInput) =>
      getApiClient().post<CrmProductDto>('/crm/inventory/products', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'inventory'] });
    },
  });
}

export function useUpdateCrmProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCrmProductInput }) =>
      getApiClient().patch<CrmProductDto>(
        `/crm/inventory/products/${id}`,
        input,
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'inventory'] });
      queryClient.invalidateQueries({
        queryKey: ['crm', 'inventory', 'product', variables.id],
      });
    },
  });
}

export function useDeleteCrmProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(
        `/crm/inventory/products/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'inventory'] });
    },
  });
}

export function useCrmProductCategories(
  params?: { page?: number; limit?: number; search?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'inventory', 'categories', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmProductCategoryDto>>(
        `/crm/inventory/categories${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateCrmProductCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCrmProductCategoryInput) =>
      getApiClient().post<CrmProductCategoryDto>(
        '/crm/inventory/categories',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['crm', 'inventory', 'categories'],
      });
    },
  });
}

export function useUpdateCrmProductCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateCrmProductCategoryInput;
    }) =>
      getApiClient().patch<CrmProductCategoryDto>(
        `/crm/inventory/categories/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['crm', 'inventory', 'categories'],
      });
    },
  });
}

export function useDeleteCrmProductCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(
        `/crm/inventory/categories/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['crm', 'inventory', 'categories'],
      });
    },
  });
}

export function useCrmStockMovements(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    productId?: string;
    type?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.productId) searchParams.set('productId', params.productId);
  if (params?.type) searchParams.set('type', params.type);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'inventory', 'movements', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmStockMovementDto>>(
        `/crm/inventory/movements${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateCrmStockMovement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCrmStockMovementInput) =>
      getApiClient().post<CrmStockMovementDto>(
        '/crm/inventory/movements',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'inventory'] });
    },
  });
}

export function useCrmInventoryAlerts(
  params?: {
    page?: number;
    limit?: number;
    acknowledged?: boolean;
    type?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.acknowledged !== undefined) {
    searchParams.set('acknowledged', String(params.acknowledged));
  }
  if (params?.type) searchParams.set('type', params.type);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'inventory', 'alerts', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmInventoryAlertDto>>(
        `/crm/inventory/alerts${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCrmLocations(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.isActive !== undefined) {
    searchParams.set('isActive', String(params.isActive));
  }
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'locations', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CrmLocationDto>>(
        `/crm/locations${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCrmLocation(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));
  return useQuery({
    queryKey: ['crm', 'locations', id],
    queryFn: () => getApiClient().get<CrmLocationDto>(`/crm/locations/${id}`),
    enabled: canFetch,
  });
}

export function useCreateCrmLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCrmLocationInput) =>
      getApiClient().post<CrmLocationDto>('/crm/locations', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'locations'] });
    },
  });
}

export function useUpdateCrmLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateCrmLocationInput;
    }) => getApiClient().patch<CrmLocationDto>(`/crm/locations/${id}`, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'locations'] });
      queryClient.invalidateQueries({
        queryKey: ['crm', 'locations', variables.id],
      });
    },
  });
}

export function useDeleteCrmLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/crm/locations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'locations'] });
    },
  });
}

export function useUploadCrmProductImages() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      productId,
      files,
    }: {
      productId: string;
      files: File[];
    }) => {
      const formData = new FormData();
      for (const file of files) {
        formData.append('images', file);
      }
      return getApiClient().postForm<CrmProductImageDto[]>(
        `/crm/inventory/products/${productId}/images`,
        formData,
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'inventory'] });
      queryClient.invalidateQueries({
        queryKey: ['crm', 'inventory', 'product', variables.productId],
      });
    },
  });
}

export function useUploadCrmProductDownload() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, file }: { productId: string; file: File }) => {
      const formData = new FormData();
      formData.append('file', file);
      return getApiClient().postForm<{
        downloadFilePath: string;
        downloadUrl: string;
      }>(`/crm/inventory/products/${productId}/download-file`, formData);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'inventory'] });
      queryClient.invalidateQueries({
        queryKey: ['crm', 'inventory', 'product', variables.productId],
      });
    },
  });
}

export function useAcknowledgeCrmInventoryAlert() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().patch<CrmInventoryAlertDto>(
        `/crm/inventory/alerts/${id}/acknowledge`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['crm', 'inventory', 'alerts'],
      });
      queryClient.invalidateQueries({
        queryKey: ['crm', 'inventory', 'stats'],
      });
    },
  });
}

export function useHrOverview(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['hr', 'overview'],
    queryFn: () => getApiClient().get<HrOverviewDto>('/hr/overview'),
    enabled: canFetch,
  });
}

export function useHrDepartments(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.isActive !== undefined) {
    searchParams.set('isActive', String(params.isActive));
  }
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['hr', 'departments', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<HrDepartmentDto>>(
        `/hr/departments${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useHrDepartmentsAll(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['hr', 'departments', 'all'],
    queryFn: () => getApiClient().get<HrDepartmentDto[]>('/hr/departments/all'),
    enabled: canFetch,
  });
}

export function useHrDepartment(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));
  return useQuery({
    queryKey: ['hr', 'departments', id],
    queryFn: () => getApiClient().get<HrDepartmentDto>(`/hr/departments/${id}`),
    enabled: canFetch,
  });
}

export function useCreateHrDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateHrDepartmentInput) =>
      getApiClient().post<HrDepartmentDto>('/hr/departments', input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr', 'departments'] });
      await queryClient.invalidateQueries({ queryKey: ['hr', 'overview'] });
    },
  });
}

export function useUpdateHrDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateHrDepartmentInput;
    }) => getApiClient().patch<HrDepartmentDto>(`/hr/departments/${id}`, input),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['hr', 'departments'] });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'departments', variables.id],
      });
      await queryClient.invalidateQueries({ queryKey: ['hr', 'overview'] });
    },
  });
}

export function useDeleteHrDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/hr/departments/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr', 'departments'] });
      await queryClient.invalidateQueries({ queryKey: ['hr', 'overview'] });
      await queryClient.invalidateQueries({ queryKey: ['hr', 'employees'] });
    },
  });
}

export function useHrPublicHolidays(
  params?: { page?: number; limit?: number; year?: number },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.year) searchParams.set('year', String(params.year));
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['hr', 'public-holidays', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<HrPublicHolidayDto>>(
        `/hr/public-holidays${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateHrPublicHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateHrPublicHolidayInput) =>
      getApiClient().post<HrPublicHolidayDto>('/hr/public-holidays', input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'public-holidays'],
      });
    },
  });
}

export function useUpdateHrPublicHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateHrPublicHolidayInput;
    }) =>
      getApiClient().patch<HrPublicHolidayDto>(
        `/hr/public-holidays/${id}`,
        input,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'public-holidays'],
      });
    },
  });
}

export function useDeleteHrPublicHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/hr/public-holidays/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'public-holidays'],
      });
    },
  });
}

export function useHrEmployees(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    departmentId?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.departmentId)
    searchParams.set('departmentId', params.departmentId);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['hr', 'employees', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<HrEmployeeDto>>(
        `/hr/employees${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useHrEmployee(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));
  return useQuery({
    queryKey: ['hr', 'employees', id],
    queryFn: () => getApiClient().get<HrEmployeeDto>(`/hr/employees/${id}`),
    enabled: canFetch,
  });
}

export function useCreateHrEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateHrEmployeeInput) =>
      getApiClient().post<HrEmployeeDto>('/hr/employees', input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr', 'employees'] });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'employees', 'status-counts'],
      });
      await queryClient.invalidateQueries({ queryKey: ['hr', 'overview'] });
      await queryClient.invalidateQueries({ queryKey: ['hr', 'departments'] });
    },
  });
}

export function useHrEmployeeProfile(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));
  return useQuery({
    queryKey: ['hr', 'employees', id, 'profile'],
    queryFn: () =>
      getApiClient().get<HrEmployeeProfileDto>(`/hr/employees/${id}/profile`),
    enabled: canFetch,
  });
}

export function useHrEmployeeAuditLogs(
  employeeId: string,
  params?: { page?: number; limit?: number },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(Boolean(employeeId) && enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['hr', 'employees', employeeId, 'audit-logs', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<HrEmployeeAuditLogDto>>(
        `/hr/employees/${employeeId}/audit-logs${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useHrEmployeeMedia(
  employeeId: string,
  params?: { page?: number; limit?: number; folderId?: string | null },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(Boolean(employeeId) && enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.folderId) searchParams.set('folderId', params.folderId);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['hr', 'employees', employeeId, 'media', params],
    queryFn: () =>
      getApiClient().get<HrEmployeeMediaListingDto>(
        `/hr/employees/${employeeId}/media${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useHrEmployeeLeaveApplications(
  employeeId: string,
  params?: { page?: number; limit?: number },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(Boolean(employeeId) && enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['hr', 'employees', employeeId, 'leave-applications', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<HrLeaveApplicationDto>>(
        `/hr/employees/${employeeId}/leave-applications${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useHrEmployeeLeaveBalances(employeeId: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(employeeId) && enabled);

  return useQuery({
    queryKey: ['hr', 'employees', employeeId, 'leave-balances'],
    queryFn: () =>
      getApiClient().get<LeaveBalanceDto[]>(
        `/hr/employees/${employeeId}/leave-balances`,
      ),
    enabled: canFetch,
  });
}

export function useHrEmployeePayslips(
  employeeId: string,
  params?: { page?: number; limit?: number },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(Boolean(employeeId) && enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['hr', 'employees', employeeId, 'payslips', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<HrPayslipDto>>(
        `/hr/employees/${employeeId}/payslips${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) =>
      getApiClient().post<{ message: string }>('/auth/change-password', input),
  });
}

export function useHrEmployeeStatusCounts(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['hr', 'employees', 'status-counts'],
    queryFn: () =>
      getApiClient().get<HrEmployeeStatusCountDto[]>(
        '/hr/employees/stats/status-counts',
      ),
    enabled: canFetch,
  });
}

export function useUploadHrEmployeeDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      employeeId,
      type,
      file,
    }: {
      employeeId: string;
      type: string;
      file: File;
    }) => {
      const formData = new FormData();
      formData.append('file', file);
      return getApiClient().postForm<HrEmployeeDocumentDto>(
        `/hr/employees/${employeeId}/documents/${type}`,
        formData,
      );
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'employees', variables.employeeId, 'profile'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'employees', variables.employeeId],
      });
    },
  });
}

export function useUpdateHrEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateHrEmployeeInput }) =>
      getApiClient().patch<HrEmployeeDto>(`/hr/employees/${id}`, input),
    onSuccess: async (data, variables) => {
      queryClient.setQueryData(['hr', 'employees', variables.id], data);
      queryClient.setQueryData(
        ['hr', 'employees', variables.id, 'profile'],
        (current: HrEmployeeProfileDto | undefined) =>
          current ? { ...current, ...data } : current,
      );
      await queryClient.invalidateQueries({ queryKey: ['hr', 'employees'] });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'employees', variables.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'employees', variables.id, 'profile'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'employees', variables.id, 'audit-logs'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'employees', 'status-counts'],
      });
      await queryClient.invalidateQueries({ queryKey: ['hr', 'overview'] });
      await queryClient.invalidateQueries({ queryKey: ['hr', 'departments'] });
    },
  });
}

export type TenantAssetType = 'logo' | 'favicon' | 'og-image';

export function useUploadTenantAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      assetType,
      file,
    }: {
      assetType: TenantAssetType;
      file: File;
    }) => {
      const formData = new FormData();
      formData.append('file', file);
      return getApiClient().postForm<{
        assetType: TenantAssetType;
        url: string;
      }>(`/tenant/settings/assets/${assetType}`, formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant', 'settings'] });
    },
  });
}
