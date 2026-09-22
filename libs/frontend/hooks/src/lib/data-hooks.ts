'use client';

import { useMemo } from 'react';

import {
  AddonCatalogItemDto,
  AddonRegistrySnapshotDto,
  AddonSubscriptionDto,
  BillingProviderDto,
  CalendarEntryDto,
  ChatMemberDto,
  ChatMessageDto,
  ChatRoomDto,
  ChatUnreadSummaryDto,
  OfficeMemoDetailDto,
  OfficeMemoDirectoryDto,
  OfficeMemoFolder,
  OfficeMemoFolderCountsDto,
  OfficeMemoListItemDto,
  InAppNotificationDto,
  InAppNotificationListDto,
  LogisticsOverviewDto,
  LogisticsPublicTrackingDto,
  LogisticsRiderDto,
  LogisticsRiderSummaryDto,
  LogisticsSettingsDto,
  LogisticsShipmentDto,
  LogisticsHubDto,
  LogisticsHubSummaryDto,
  LogisticsZoneDto,
  LogisticsZoneSummaryDto,
  LogisticsDeliveryRunDto,
  LogisticsDispatchBoardDto,
  LogisticsPricingRuleDto,
  LogisticsPricingQuoteDto,
  LogisticsCodOverviewDto,
  LogisticsCodShipmentDto,
  LogisticsRiderCommissionDto,
  LogisticsContactDto,
  LogisticsContactProfileDto,
  LogisticsMapViewDto,
  LogisticsMapConfigDto,
  LogisticsGeocodeResultDto,
  PropertyAgentAssignmentDto,
  PropertyAgentCommissionDto,
  PropertyAgentDto,
  PropertyAgentOverviewDto,
  PropertyAgentPayoutDto,
  PropertyAgentProfileDto,
  PropertyAgentTerritoryDto,
  PropertyAgentVisitDto,
  CheckoutSessionDto,
  CrmActivityDto,
  CrmContactDto,
  CrmContactDocumentDto,
  CrmContactStatsDto,
  CrmInventoryAlertDto,
  CrmInventoryStatsDto,
  CrmLocationDto,
  CrmInvoiceDto,
  CrmProductImageDto,
  CrmInvoiceOverviewDto,
  CrmInvoiceStatsDto,
  CrmLeadDto,
  CrmPipelineColumnDto,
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
  HrAttendanceSettingsDto,
  HrAttendanceTodayDto,
  HrAttendanceOverviewDto,
  HrAttendanceEntryDto,
  HrClockActionDto,
  HrDepartmentDto,
  HrEmployeeDto,
  HrPublicHolidayDto,
  HrEmployeeDocumentDto,
  HrEmployeeAuditLogDto,
  HrEmployeeMediaListingDto,
  HrEmployeeMediaShareDto,
  MediaLibraryEmployeeDto,
  MediaShareTargetDto,
  TenantMediaShareDto,
  HrEmployeeMediaFileDto,
  HrEmployeeMediaFolderDto,
  MediaUnlockResponseDto,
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
  TimesheetEntryDto,
  TimesheetOverviewDto,
  ReportsOverviewDto,
  ReportsAnalyticsDto,
  ReportsDetailDto,
  TimesheetPeriodDetailDto,
  TimesheetPeriodListItemDto,
  TimesheetReportDto,
  TimesheetSettingsDto,
  MembershipAuthorizationDto,
  RoleSummaryDto,
  PermissionDefinitionDto,
  MembershipAccessMemberDto,
  PaginatedDto,
  PayrollOverviewDto,
  PayrollRunDetailDto,
  PayrollRunDto,
  PayrollSettingsDto,
  PayrollStatutoryDeductionDto,
  PayrollTaxBandDto,
  PayrollTaxReliefDto,
  NigeriaPayeBreakdownDto,
  SalaryStructureDto,
  PayrollEmployeeOptionDto,
  PayrollGlAccountDto,
  PropertyDetailDto,
  ProjectBoardColumnDto,
  ProjectDetailDto,
  ProjectExpenseDto,
  ProjectFinanceSummaryDto,
  ProjectIncomeDto,
  ProjectMemberDto,
  ProjectMilestoneDto,
  ProjectMilestonesOverviewDto,
  ProjectMilestoneDetailDto,
  ProjectScheduleDto,
  ProjectSummaryDto,
  ProjectTaskDetailDto,
  ProjectTaskDto,
  ProjectsOverviewDto,
  PropertyLookupOptionDto,
  PropertyStatusOptionDto,
  PropertyEstateDetailDto,
  PropertyEstateOverviewDto,
  PropertyEstateSummaryDto,
  PropertyCoOwnershipDto,
  PropertyOwnerDetailDto,
  PropertyOwnerDto,
  PropertyOwnershipEventDto,
  PropertyOwnershipGroupedDto,
  PropertyOwnershipOverviewDto,
  PropertyOwnershipRecordDto,
  PropertyListingDetailDto,
  PropertyListingStatsDto,
  PropertyListingSummaryDto,
  PropertyStatusStatsDto,
  PropertyAllocationResultDto,
  PropertyOwnershipAuditLogDto,
  PropertyOwnershipDocumentDto,
  PropertyOwnershipDocumentsListDto,
  PropertyOwnershipRequestDetailDto,
  PropertyOwnershipRequestSummaryDto,
  ContactOwnedPropertyDto,
  ContactOwnershipDocumentsDto,
  BulkImportResultDto,
  PropertySummaryDto,
  GeoStateDto,
  GeoLgaDto,
  ResidentDto,
  LeaseDto,
  LeasePaymentDto,
  TenancyFeeTypeOptionDto,
  TenancySettingsDto,
  UnitSummaryDto,
  TenantAddonDto,
  TenantAuditTrailEntryDto,
  TenantSettingsDto,
  WorkflowActionDto,
  WorkflowAttachmentDto,
  WorkflowEligibleApproverDto,
  WorkflowOverviewDto,
  WorkflowRequestDetailDto,
  WorkflowRequestSummaryDto,
  WorkflowStepDto,
  WorkflowTypeDto,
  AiChatResponseDto,
  AiConversationDetailDto,
  AiConversationSummaryDto,
  AiDailyBriefingDto,
  AiSettingsDto,
  AiUsageSummaryDto,
  AiAuditLogDto,
  AiKnowledgeDocumentDto,
} from '@saas/types';
import {
  CheckoutInput,
  CreateCrmActivityInput,
  CreateCalendarEntryInput,
  CreateLogisticsShipmentInput,
  CreateLogisticsRiderInput,
  AssignLogisticsRiderInput,
  FailLogisticsDeliveryInput,
  LogisticsShipmentActionInput,
  ReturnLogisticsShipmentInput,
  TransitionLogisticsShipmentInput,
  UpdateLogisticsSettingsInput,
  UpdateLogisticsShipmentInput,
  UpdateLogisticsRiderInput,
  CreateLogisticsHubInput,
  UpdateLogisticsHubInput,
  CreateLogisticsZoneInput,
  UpdateLogisticsZoneInput,
  CreateLogisticsDeliveryRunInput,
  UpdateLogisticsDeliveryRunInput,
  MoveShipmentToHubInput,
  SetShipmentZoneInput,
  CreateLogisticsPricingRuleInput,
  UpdateLogisticsPricingRuleInput,
  QuoteLogisticsPricingInput,
  CollectLogisticsCodInput,
  RemitLogisticsCodInput,
  SettleLogisticsCodInput,
  UpdateLogisticsCommissionInput,
  CreateLogisticsContactInput,
  UpdateLogisticsContactInput,
  NotifyLogisticsShipmentInput,
  NotifyLogisticsContactInput,
  GeocodeLogisticsInput,
  CreatePropertyAgentAssignmentInput,
  CreatePropertyAgentInput,
  CreatePropertyAgentPayoutInput,
  CreatePropertyAgentTerritoryInput,
  CreatePropertyAgentVisitInput,
  CreateManualAgentCommissionInput,
  CreateCrmContactInput,
  BulkImportCrmContactsInput,
  BulkImportPropertiesInput,
  CreateCrmInvoiceInput,
  CreateCrmLeadInput,
  CreateCrmLocationInput,
  CreateCrmPaymentInput,
  CreateCrmPipelineStageInput,
  CreateCrmProductCategoryInput,
  CreateCrmProductInput,
  CreateCrmStockMovementInput,
  CreatePropertyInput,
  CreateBuildingInput,
  CreateUnitInput,
  CreatePropertyListingInput,
  CreateResidentInput,
  CreateLeaseInput,
  CreateLeasePaymentInput,
  SendTenantReminderInput,
  UpdateLeaseInput,
  UpdateResidentInput,
  UpdateTenancySettingsInput,
  CreateOwnerInput,
  CreatePropertyEstateInput,
  AssignPropertyEstatePropertiesInput,
  AllocatePropertyOwnerInput,
  AllocatePropertyContactsInput,
  CreatePropertyOwnershipDeallocationRequestInput,
  ReviewPropertyOwnershipRequestInput,
  CreateHrDepartmentInput,
  CreateHrPublicHolidayInput,
  CreateHrEmployeeInput,
  ChangePasswordInput,
  CreateLeaveApplicationInput,
  CreateLeaveTypeInput,
  CreatePayrollRunInput,
  CreatePayrollStatutoryDeductionInput,
  CreatePayrollTaxBandInput,
  CreatePayrollTaxReliefInput,
  CreateProjectInput,
  CreateProjectMilestoneInput,
  CreateProjectMemberInput,
  CreateProjectTaskCommentInput,
  CreateProjectTaskInput,
  CreateSalaryStructureInput,
  SimulatePayeInput,
  UpdatePayrollSettingsInput,
  UpdatePayrollStatutoryDeductionInput,
  UpdatePayrollTaxBandInput,
  UpdatePayrollTaxReliefInput,
  UpdateProjectInput,
  UpdateProjectMemberInput,
  UpdateProjectMilestoneInput,
  UpdateProjectTaskInput,
  UpdateProjectTaskStatusInput,
  UpdateSalaryStructureInput,
  UpdateLeaveApplicationStatusInput,
  UpdateLeaveTypeInput,
  CreatePropertyStatusOptionInput,
  CreatePropertyKindOptionInput,
  CreatePropertyCategoryOptionInput,
  MoveCrmLeadStageInput,
  UpdateCrmActivityInput,
  UpdateCalendarEntryInput,
  UpdatePropertyAgentAssignmentInput,
  UpdatePropertyAgentInput,
  UpdatePropertyAgentTerritoryInput,
  UpdateCrmContactInput,
  UpdateCrmInvoiceInput,
  UpdateCrmLeadInput,
  UpdateCrmLocationInput,
  UpdateCrmPaymentInput,
  UpdateCrmPipelineStageInput,
  UpdateCrmProductCategoryInput,
  UpdateCrmProductInput,
  UpdatePropertyInput,
  UpdatePropertyListingInput,
  SubmitPropertyListingInquiryInput,
  UpdatePropertyEstateInput,
  UpdateHrDepartmentInput,
  UpdateHrPublicHolidayInput,
  UpdateHrEmployeeInput,
  UpdatePropertyStatusOptionInput,
  UpdatePropertyKindOptionInput,
  UpdatePropertyCategoryOptionInput,
  TransferPropertyOwnershipInput,
  CreatePropertyOwnershipTransferRequestInput,
  UpdatePropertyAllocationInput,
  UpdateOwnerInput,
  UpdateTenantSettingsInput,
  ApproveWorkflowRequestInput,
  CancelWorkflowRequestInput,
  ClarificationWorkflowRequestInput,
  CreateWorkflowRequestInput,
  CreateWorkflowTypeInput,
  DelegateWorkflowRequestInput,
  FinalApproveWorkflowRequestInput,
  ReassignWorkflowRequestInput,
  RejectWorkflowRequestInput,
  ReturnWorkflowRequestInput,
  SubmitWorkflowRequestInput,
  UpdateWorkflowRequestInput,
  UpdateWorkflowTypeInput,
  AiChatInput,
  ConfirmAiActionInput,
  CreateAiConversationInput,
  UpdateAiConversationInput,
  UpdateAiSettingsInput,
  CreateOfficeMemoInput,
  UpdateOfficeMemoInput,
} from '@saas/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@saas/api-client';
import {
  notifyPaymentTransaction,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { getApiClient, useAuth } from '@saas/web-auth';
import {
  ADDON_SLUGS,
  isReadableAddonEntitlement,
  queueAddonTour,
} from '@saas/constants';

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
    kind?: string;
    category?: string;
    city?: string;
    estateId?: string;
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
  if (params?.kind) searchParams.set('kind', params.kind);
  if (params?.category) searchParams.set('category', params.category);
  if (params?.city) searchParams.set('city', params.city);
  if (params?.estateId) searchParams.set('estateId', params.estateId);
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

export function usePropertyStatusStats(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['properties', 'stats'],
    queryFn: () =>
      getApiClient().get<PropertyStatusStatsDto>('/properties/stats'),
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

export function useBuildingUnits(buildingId: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(buildingId) && enabled);

  return useQuery({
    queryKey: ['building-units', buildingId],
    queryFn: () =>
      getApiClient().get<UnitSummaryDto[]>(`/buildings/${buildingId}/units`),
    enabled: canFetch,
  });
}

export function useCreateBuilding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      propertyId,
      input,
    }: {
      propertyId: string;
      input: CreateBuildingInput;
    }) =>
      getApiClient().post<PropertyDetailDto['buildings'][number]>(
        `/properties/${propertyId}/buildings`,
        input,
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['property', variables.propertyId],
      });
    },
  });
}

export function useCreateUnit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      propertyId,
      buildingId,
      input,
    }: {
      propertyId: string;
      buildingId: string;
      input: CreateUnitInput;
    }) =>
      getApiClient().post<UnitSummaryDto>(
        `/buildings/${buildingId}/units`,
        input,
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['building-units', variables.buildingId],
      });
      queryClient.invalidateQueries({
        queryKey: ['property', variables.propertyId],
      });
    },
  });
}

export function useGeoStates(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);

  return useQuery({
    queryKey: ['geo-states'],
    queryFn: () => getApiClient().get<GeoStateDto[]>('/geo/states'),
    enabled: canFetch,
    staleTime: 24 * 60 * 60 * 1000,
  });
}

export function useGeoLgas(stateId?: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(stateId) && enabled);

  return useQuery({
    queryKey: ['geo-lgas', stateId],
    queryFn: () =>
      getApiClient().get<GeoLgaDto[]>(
        `/geo/lgas?stateId=${encodeURIComponent(stateId!)}`,
      ),
    enabled: canFetch,
    staleTime: 24 * 60 * 60 * 1000,
  });
}

export function useResidents(params?: {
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
    queryKey: ['residents', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<ResidentDto>>(
        `/residents${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useResident(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));

  return useQuery({
    queryKey: ['residents', id],
    queryFn: () => getApiClient().get<ResidentDto>(`/residents/${id}`),
    enabled: canFetch,
  });
}

export function useCreateResident() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateResidentInput) =>
      getApiClient().post<ResidentDto>('/residents', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['residents'] });
    },
  });
}

export function useUpdateResident() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateResidentInput }) =>
      getApiClient().patch<ResidentDto>(`/residents/${id}`, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['residents'] });
      queryClient.invalidateQueries({ queryKey: ['residents', variables.id] });
    },
  });
}

export function useLeases(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  statuses?: string;
  unitId?: string;
  residentId?: string;
  renewalWithinDays?: number;
}) {
  const canFetch = useAuthQueryEnabled(true);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.statuses) searchParams.set('statuses', params.statuses);
  if (params?.unitId) searchParams.set('unitId', params.unitId);
  if (params?.residentId) searchParams.set('residentId', params.residentId);
  if (params?.renewalWithinDays) {
    searchParams.set('renewalWithinDays', String(params.renewalWithinDays));
  }
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['leases', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LeaseDto>>(
        `/leases${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLease(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));

  return useQuery({
    queryKey: ['leases', id],
    queryFn: () => getApiClient().get<LeaseDto>(`/leases/${id}`),
    enabled: canFetch,
  });
}

export function useCreateLease() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLeaseInput) =>
      getApiClient().post<LeaseDto>('/leases', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leases'] });
      queryClient.invalidateQueries({ queryKey: ['residents'] });
      queryClient.invalidateQueries({ queryKey: ['building-units'] });
    },
  });
}

export function useUpdateLease() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateLeaseInput }) =>
      getApiClient().patch<LeaseDto>(`/leases/${id}`, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['leases'] });
      queryClient.invalidateQueries({ queryKey: ['leases', variables.id] });
    },
  });
}

export function useActivateLease() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<LeaseDto>(`/leases/${id}/activate`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leases'] });
      queryClient.invalidateQueries({ queryKey: ['residents'] });
      queryClient.invalidateQueries({ queryKey: ['building-units'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

export function useTerminateLease() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<LeaseDto>(`/leases/${id}/terminate`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leases'] });
      queryClient.invalidateQueries({ queryKey: ['residents'] });
      queryClient.invalidateQueries({ queryKey: ['building-units'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

export function useCancelLease() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<LeaseDto>(`/leases/${id}/cancel`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leases'] });
    },
  });
}

export function useLeasePayments(leaseId: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(leaseId) && enabled);

  return useQuery({
    queryKey: ['lease-payments', leaseId],
    queryFn: () =>
      getApiClient().get<LeasePaymentDto[]>(`/leases/${leaseId}/payments`),
    enabled: canFetch,
  });
}

export function useCreateLeasePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      leaseId,
      input,
      postToLedger,
    }: {
      leaseId: string;
      input: CreateLeasePaymentInput;
      postToLedger?: boolean;
    }) => {
      const payment = await getApiClient().post<LeasePaymentDto>(
        `/leases/${leaseId}/payments`,
        input,
      );
      if (postToLedger && !payment.postedToGl) {
        await getApiClient().post(
          `/accounting/journal/leases/payments/${payment.id}/post`,
          {},
        );
        return { ...payment, postedToGl: true };
      }
      return payment;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['leases'] });
      queryClient.invalidateQueries({
        queryKey: ['lease-payments', variables.leaseId],
      });
      queryClient.invalidateQueries({ queryKey: ['accounting-postings'] });
    },
  });
}

export function useTenancySettings() {
  const canFetch = useAuthQueryEnabled(true);

  return useQuery({
    queryKey: ['tenancy-settings'],
    queryFn: () => getApiClient().get<TenancySettingsDto>('/tenancy/settings'),
    enabled: canFetch,
  });
}

export function useTenancyFeeTypes() {
  const canFetch = useAuthQueryEnabled(true);

  return useQuery({
    queryKey: ['tenancy-fee-types'],
    queryFn: () =>
      getApiClient().get<TenancyFeeTypeOptionDto[]>('/tenancy/fee-types'),
    enabled: canFetch,
  });
}

export function useUpdateTenancySettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateTenancySettingsInput) =>
      getApiClient().patch<TenancySettingsDto>('/tenancy/settings', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenancy-settings'] });
    },
  });
}

export function useSendTenantReminder() {
  return useMutation({
    mutationFn: ({
      residentId,
      input,
    }: {
      residentId: string;
      input: SendTenantReminderInput;
    }) =>
      getApiClient().post<{
        emailSent: boolean;
        smsQueued: boolean;
        channel: string;
        type: string;
        toEmail: string | null;
        toPhone: string | null;
      }>(`/residents/${residentId}/reminders`, input),
  });
}

export async function downloadLeaseReceipt(leaseId: string) {
  try {
    const data = await getApiClient().get<{
      pdf: string;
      filename: string;
      contentType: string;
    }>(`/leases/${leaseId}/receipt`);
    const binary = atob(data.pdf);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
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
      'Receipt downloaded',
      'Your lease payment receipt PDF has been saved.',
    );
  } catch (error) {
    notifyTransactionError(
      'Receipt download failed',
      error instanceof ApiError
        ? error.message
        : 'Could not download the receipt PDF. Please try again.',
    );
    throw error;
  }
}

export async function downloadLeasePaymentReceipt(
  leaseId: string,
  _paymentId?: string,
) {
  return downloadLeaseReceipt(leaseId);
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

export function usePropertyListings(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    listingType?: string;
    propertyId?: string;
    estateId?: string;
    featured?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.listingType) searchParams.set('listingType', params.listingType);
  if (params?.propertyId) searchParams.set('propertyId', params.propertyId);
  if (params?.estateId) searchParams.set('estateId', params.estateId);
  if (params?.featured) searchParams.set('featured', 'true');
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['property-listings', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyListingSummaryDto>>(
        `/property-listings${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyListingStats(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);

  return useQuery({
    queryKey: ['property-listings', 'stats'],
    queryFn: () =>
      getApiClient().get<PropertyListingStatsDto>('/property-listings/stats'),
    enabled: canFetch,
  });
}

export function usePropertyListing(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));

  return useQuery({
    queryKey: ['property-listing', id],
    queryFn: () =>
      getApiClient().get<PropertyListingDetailDto>(`/property-listings/${id}`),
    enabled: canFetch,
  });
}

export function useCreatePropertyListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyListingInput) =>
      getApiClient().post<PropertyListingSummaryDto>(
        '/property-listings',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-listings'] });
    },
  });
}

export function useUpdatePropertyListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePropertyListingInput;
    }) =>
      getApiClient().patch<PropertyListingSummaryDto>(
        `/property-listings/${id}`,
        input,
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['property-listings'] });
      queryClient.invalidateQueries({
        queryKey: ['property-listing', variables.id],
      });
    },
  });
}

export function usePublishPropertyListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<PropertyListingSummaryDto>(
        `/property-listings/${id}/publish`,
      ),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['property-listings'] });
      queryClient.invalidateQueries({ queryKey: ['property-listing', id] });
    },
  });
}

export function useUnpublishPropertyListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<PropertyListingSummaryDto>(
        `/property-listings/${id}/unpublish`,
      ),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['property-listings'] });
      queryClient.invalidateQueries({ queryKey: ['property-listing', id] });
    },
  });
}

export function useArchivePropertyListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<PropertyListingSummaryDto>(
        `/property-listings/${id}/archive`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-listings'] });
    },
  });
}

export function useRecordPropertyListingView() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<{ message: string }>(`/property-listings/${id}/view`),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['property-listing', id] });
      queryClient.invalidateQueries({ queryKey: ['property-listings'] });
    },
  });
}

export function useSubmitPropertyListingInquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: SubmitPropertyListingInquiryInput;
    }) =>
      getApiClient().post<{ message: string; leadId: string }>(
        `/property-listings/${id}/inquiries`,
        input,
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['property-listing', variables.id],
      });
      queryClient.invalidateQueries({ queryKey: ['property-listings'] });
    },
  });
}

export function usePropertyEstates(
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
    queryKey: ['property-estates', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyEstateSummaryDto>>(
        `/properties/estates${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyEstatesAll(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['property-estates', 'all'],
    queryFn: async () => {
      try {
        const all = await getApiClient().get<
          PropertyEstateSummaryDto[] | PaginatedDto<PropertyEstateSummaryDto>
        >('/properties/estates/all');
        if (Array.isArray(all)) {
          return all.filter((estate) => estate.isActive);
        }
        if (all && Array.isArray(all.data)) {
          return all.data.filter((estate) => estate.isActive);
        }
      } catch {
        // Fall back to paginated list below.
      }

      const paginated = await getApiClient().get<
        PaginatedDto<PropertyEstateSummaryDto>
      >('/properties/estates?page=1&limit=100&isActive=true');
      return paginated.data.filter((estate) => estate.isActive);
    },
    enabled: canFetch,
    retry: 2,
    refetchOnMount: 'always',
  });
}

export function usePropertyEstate(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));
  return useQuery({
    queryKey: ['property-estates', id],
    queryFn: () =>
      getApiClient().get<PropertyEstateDetailDto>(`/properties/estates/${id}`),
    enabled: canFetch,
  });
}

export function usePropertyEstateOverview(id: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(id) && enabled);
  return useQuery({
    queryKey: ['property-estates', id, 'overview'],
    queryFn: () =>
      getApiClient().get<PropertyEstateOverviewDto>(
        `/properties/estates/${id}/overview`,
      ),
    enabled: canFetch,
  });
}

export function useCreatePropertyEstate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyEstateInput) =>
      getApiClient().post<PropertyEstateSummaryDto>(
        '/properties/estates',
        input,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['property-estates'] });
    },
  });
}

export function useUpdatePropertyEstate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePropertyEstateInput;
    }) =>
      getApiClient().patch<PropertyEstateSummaryDto>(
        `/properties/estates/${id}`,
        input,
      ),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['property-estates'] });
      await queryClient.invalidateQueries({
        queryKey: ['property-estates', variables.id],
      });
    },
  });
}

export function useDeletePropertyEstate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/properties/estates/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['property-estates'] });
      await queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

export function useAssignPropertyEstateProperties() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: AssignPropertyEstatePropertiesInput;
    }) =>
      getApiClient().post<PropertyEstateDetailDto>(
        `/properties/estates/${id}/properties`,
        input,
      ),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['property-estates'] });
      await queryClient.invalidateQueries({
        queryKey: ['property-estates', variables.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ['property-estates', variables.id, 'overview'],
      });
      await queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

export function useUnassignPropertyEstateProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      estateId,
      propertyId,
    }: {
      estateId: string;
      propertyId: string;
    }) =>
      getApiClient().delete<PropertyEstateDetailDto>(
        `/properties/estates/${estateId}/properties/${propertyId}`,
      ),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['property-estates'] });
      await queryClient.invalidateQueries({
        queryKey: ['property-estates', variables.estateId],
      });
      await queryClient.invalidateQueries({
        queryKey: ['property-estates', variables.estateId, 'overview'],
      });
      await queryClient.invalidateQueries({ queryKey: ['properties'] });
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

export function usePropertyKindOptionsPaginated(params?: {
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
    queryKey: ['property-kind-options', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyLookupOptionDto>>(
        `/property-kind-options${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

async function fetchPropertyKindOptionsAll(): Promise<
  PropertyLookupOptionDto[]
> {
  try {
    const all = await getApiClient().get<
      PropertyLookupOptionDto[] | PaginatedDto<PropertyLookupOptionDto>
    >('/property-kind-options/all');
    if (Array.isArray(all)) {
      return all.filter((option) => option.isActive);
    }
    if (all && Array.isArray(all.data)) {
      return all.data.filter((option) => option.isActive);
    }
  } catch {
    // Fall back to the paginated list endpoint below.
  }

  const paginated = await getApiClient().get<
    PaginatedDto<PropertyLookupOptionDto>
  >('/property-kind-options?page=1&limit=100');
  return paginated.data.filter((option) => option.isActive);
}

export function usePropertyKindOptionsAll(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['property-kind-options', 'all'],
    queryFn: fetchPropertyKindOptionsAll,
    enabled: canFetch,
    retry: 2,
    refetchOnMount: 'always',
  });
}

export function useCreatePropertyKindOption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyKindOptionInput) =>
      getApiClient().post<PropertyLookupOptionDto>(
        '/property-kind-options',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-kind-options'] });
    },
  });
}

export function useUpdatePropertyKindOption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePropertyKindOptionInput;
    }) =>
      getApiClient().patch<PropertyLookupOptionDto>(
        `/property-kind-options/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-kind-options'] });
    },
  });
}

export function useDeletePropertyKindOption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(
        `/property-kind-options/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-kind-options'] });
    },
  });
}

export function usePropertyCategoryOptionsPaginated(params?: {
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
    queryKey: ['property-category-options', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyLookupOptionDto>>(
        `/property-category-options${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

async function fetchPropertyCategoryOptionsAll(): Promise<
  PropertyLookupOptionDto[]
> {
  try {
    const all = await getApiClient().get<
      PropertyLookupOptionDto[] | PaginatedDto<PropertyLookupOptionDto>
    >('/property-category-options/all');
    if (Array.isArray(all)) {
      return all.filter((option) => option.isActive);
    }
    if (all && Array.isArray(all.data)) {
      return all.data.filter((option) => option.isActive);
    }
  } catch {
    // Fall back to the paginated list endpoint below.
  }

  const paginated = await getApiClient().get<
    PaginatedDto<PropertyLookupOptionDto>
  >('/property-category-options?page=1&limit=100');
  return paginated.data.filter((option) => option.isActive);
}

export function usePropertyCategoryOptionsAll(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['property-category-options', 'all'],
    queryFn: fetchPropertyCategoryOptionsAll,
    enabled: canFetch,
    retry: 2,
    refetchOnMount: 'always',
  });
}

export function useCreatePropertyCategoryOption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyCategoryOptionInput) =>
      getApiClient().post<PropertyLookupOptionDto>(
        '/property-category-options',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['property-category-options'],
      });
    },
  });
}

export function useUpdatePropertyCategoryOption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePropertyCategoryOptionInput;
    }) =>
      getApiClient().patch<PropertyLookupOptionDto>(
        `/property-category-options/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['property-category-options'],
      });
    },
  });
}

export function useDeletePropertyCategoryOption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(
        `/property-category-options/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['property-category-options'],
      });
    },
  });
}

export function usePropertyOwners(params?: {
  page?: number;
  limit?: number;
  search?: string;
  withPropertiesOnly?: boolean;
}) {
  const canFetch = useAuthQueryEnabled(true);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.withPropertiesOnly === false) {
    searchParams.set('withPropertiesOnly', 'false');
  }
  const query = searchParams.toString();
  return useQuery({
    queryKey: ['property-owners', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyOwnerDto>>(
        `/owners${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyOwner(id: string) {
  const canFetch = useAuthQueryEnabled(Boolean(id));
  return useQuery({
    queryKey: ['property-owners', id],
    queryFn: () => getApiClient().get<PropertyOwnerDetailDto>(`/owners/${id}`),
    enabled: canFetch,
  });
}

export function useCreatePropertyOwner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOwnerInput) =>
      getApiClient().post<PropertyOwnerDto>('/owners', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-owners'] });
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

export function useUpdatePropertyOwner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateOwnerInput }) =>
      getApiClient().patch<PropertyOwnerDto>(`/owners/${id}`, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['property-owners'] });
      queryClient.invalidateQueries({
        queryKey: ['property-owners', variables.id],
      });
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
    },
  });
}

export function useDeletePropertyOwner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/owners/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-owners'] });
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

export function usePropertyOwnershipOverview() {
  const canFetch = useAuthQueryEnabled(true);
  return useQuery({
    queryKey: ['property-ownership', 'overview'],
    queryFn: () =>
      getApiClient().get<PropertyOwnershipOverviewDto>(
        '/property-ownership/overview',
      ),
    enabled: canFetch,
  });
}

export function usePropertyOwnershipRecords(params?: {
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
    queryKey: ['property-ownership', 'records', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyOwnershipRecordDto>>(
        `/property-ownership/records${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyOwnershipRecordsGrouped(params?: {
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
    queryKey: ['property-ownership', 'records/grouped', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyOwnershipGroupedDto>>(
        `/property-ownership/records/grouped${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyOwnershipHistory(params?: {
  page?: number;
  limit?: number;
  search?: string;
  propertyId?: string;
}) {
  const canFetch = useAuthQueryEnabled(true);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.propertyId) searchParams.set('propertyId', params.propertyId);
  const query = searchParams.toString();
  return useQuery({
    queryKey: ['property-ownership', 'history', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyOwnershipEventDto>>(
        `/property-ownership/history${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyCoOwnership(params?: {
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
    queryKey: ['property-ownership', 'co-ownership', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyCoOwnershipDto>>(
        `/property-ownership/co-ownership${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyOwnershipRequests(params?: {
  page?: number;
  limit?: number;
  status?: string;
  requestType?: string;
  propertyId?: string;
  pendingApprovals?: boolean;
}) {
  const canFetch = useAuthQueryEnabled(true);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.status) searchParams.set('status', params.status);
  if (params?.requestType) searchParams.set('requestType', params.requestType);
  if (params?.propertyId) searchParams.set('propertyId', params.propertyId);
  if (params?.pendingApprovals) searchParams.set('pendingApprovals', 'true');
  const query = searchParams.toString();
  const path = params?.pendingApprovals
    ? '/property-ownership/requests/pending'
    : '/property-ownership/requests';
  return useQuery({
    queryKey: ['property-ownership', 'requests', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyOwnershipRequestSummaryDto>>(
        `${path}${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyOwnershipRequest(requestId: string) {
  const canFetch = useAuthQueryEnabled(Boolean(requestId));
  return useQuery({
    queryKey: ['property-ownership', 'requests', requestId],
    queryFn: () =>
      getApiClient().get<PropertyOwnershipRequestDetailDto>(
        `/property-ownership/requests/${requestId}`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyOwnershipAuditLogs(params?: {
  page?: number;
  limit?: number;
  propertyId?: string;
  ownerId?: string;
  requestId?: string;
  contactId?: string;
}) {
  const canFetch = useAuthQueryEnabled(true);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.propertyId) searchParams.set('propertyId', params.propertyId);
  if (params?.ownerId) searchParams.set('ownerId', params.ownerId);
  if (params?.requestId) searchParams.set('requestId', params.requestId);
  if (params?.contactId) searchParams.set('contactId', params.contactId);
  const query = searchParams.toString();
  return useQuery({
    queryKey: ['property-ownership', 'audit-logs', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyOwnershipAuditLogDto>>(
        `/property-ownership/audit-logs${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useTenantAuditTrail(
  params: {
    page?: number;
    limit?: number;
    addonSlug?: string;
    action?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.addonSlug) searchParams.set('addonSlug', params.addonSlug);
  if (params.action) searchParams.set('action', params.action);
  if (params.search) searchParams.set('search', params.search);
  if (params.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['audit-trail', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<TenantAuditTrailEntryDto>>(
        `/audit-trail${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export async function downloadTenantAuditTrailExport(params: {
  format: 'pdf' | 'xlsx';
  addonSlug?: string;
  action?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const searchParams = new URLSearchParams({ format: params.format });
  if (params.addonSlug) searchParams.set('addonSlug', params.addonSlug);
  if (params.action) searchParams.set('action', params.action);
  if (params.search) searchParams.set('search', params.search);
  if (params.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params.dateTo) searchParams.set('dateTo', params.dateTo);

  try {
    const data = await getApiClient().get<{
      file: string;
      filename: string;
      contentType: string;
    }>(`/audit-trail/export?${searchParams.toString()}`);

    const binary = atob(data.file);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    const blob = new Blob([bytes], { type: data.contentType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = data.filename;
    anchor.click();
    URL.revokeObjectURL(url);

    notifyTransactionSuccess(
      'Audit trail exported',
      params.format === 'pdf'
        ? 'Your audit trail PDF has been saved.'
        : 'Your audit trail Excel file has been saved.',
    );
  } catch (error) {
    notifyTransactionError(
      'Export failed',
      error instanceof ApiError
        ? error.message
        : 'Could not export audit trail records. Please try again.',
    );
    throw error;
  }
}

export function useContactOwnedProperties(contactId: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(contactId) && enabled);
  return useQuery({
    queryKey: ['property-ownership', 'contacts', contactId, 'properties'],
    queryFn: () =>
      getApiClient().get<{
        contactId: string;
        properties: ContactOwnedPropertyDto[];
      }>(`/property-ownership/contacts/${contactId}/properties`),
    enabled: canFetch,
  });
}

export function useContactOwnershipDocuments(
  contactId: string,
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(Boolean(contactId) && enabled);
  return useQuery({
    queryKey: ['property-ownership', 'contacts', contactId, 'documents'],
    queryFn: () =>
      getApiClient().get<ContactOwnershipDocumentsDto>(
        `/property-ownership/contacts/${contactId}/documents`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyOwnershipDocuments(
  filters: {
    propertyId?: string;
    ownerId?: string;
    requestId?: string;
    eventId?: string;
    contactId?: string;
  },
  enabled = true,
) {
  const hasFilter = Boolean(
    filters.propertyId ||
      filters.ownerId ||
      filters.requestId ||
      filters.eventId ||
      filters.contactId,
  );
  const canFetch = useAuthQueryEnabled(hasFilter && enabled);
  const searchParams = new URLSearchParams();
  if (filters.propertyId) searchParams.set('propertyId', filters.propertyId);
  if (filters.ownerId) searchParams.set('ownerId', filters.ownerId);
  if (filters.requestId) searchParams.set('requestId', filters.requestId);
  if (filters.eventId) searchParams.set('eventId', filters.eventId);
  if (filters.contactId) searchParams.set('contactId', filters.contactId);
  const query = searchParams.toString();
  return useQuery({
    queryKey: ['property-ownership', 'documents', filters],
    queryFn: () =>
      getApiClient().get<PropertyOwnershipDocumentsListDto>(
        `/property-ownership/documents${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export async function downloadPropertyOwnershipDocument(
  documentId: string,
  fallbackFileName?: string,
) {
  const data = await getApiClient().get<{
    file: string;
    fileName: string;
    contentType: string;
  }>(`/property-ownership/documents/${documentId}/download`);
  const binary = atob(data.file);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  const blob = new Blob([bytes], {
    type: data.contentType || 'application/octet-stream',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = data.fileName || fallbackFileName || 'document';
  anchor.click();
  URL.revokeObjectURL(url);
}

export function useSubmitPropertyAllocationRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      payload,
      files,
      documentTypes,
    }: {
      payload: AllocatePropertyContactsInput;
      files: File[];
      documentTypes: string[];
    }) => {
      const formData = new FormData();
      formData.append('payload', JSON.stringify(payload));
      for (const file of files) {
        formData.append('files', file);
      }
      for (const documentType of documentTypes) {
        formData.append('documentTypes', documentType);
      }
      return getApiClient().postForm<PropertyOwnershipRequestDetailDto>(
        '/property-ownership/requests/allocation',
        formData,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
    },
  });
}

export function useSubmitPropertyDeallocationRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyOwnershipDeallocationRequestInput) =>
      getApiClient().post<PropertyOwnershipRequestDetailDto>(
        '/property-ownership/requests/deallocation',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
    },
  });
}

export function useReviewPropertyOwnershipRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      input,
    }: {
      requestId: string;
      input: ReviewPropertyOwnershipRequestInput;
    }) =>
      getApiClient().patch<PropertyOwnershipRequestDetailDto>(
        `/property-ownership/requests/${requestId}/review`,
        input,
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({
        queryKey: ['property-ownership', 'requests', variables.requestId],
      });
      queryClient.invalidateQueries({ queryKey: ['property-owners'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      queryClient.invalidateQueries({ queryKey: ['property'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
    },
  });
}

export function useCancelPropertyOwnershipRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) =>
      getApiClient().patch<PropertyOwnershipRequestDetailDto>(
        `/property-ownership/requests/${requestId}/cancel`,
        {},
      ),
    onSuccess: (_, requestId) => {
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({
        queryKey: ['property-ownership', 'requests', requestId],
      });
    },
  });
}

export function useAllocatePropertyOwner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AllocatePropertyOwnerInput) =>
      getApiClient().post<PropertyOwnershipRecordDto>(
        '/property-ownership/allocate',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({ queryKey: ['property-owners'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      queryClient.invalidateQueries({ queryKey: ['property'] });
    },
  });
}

export function useAllocatePropertyWithDocuments() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      payload,
      files,
      documentTypes,
    }: {
      payload: AllocatePropertyContactsInput;
      files: File[];
      documentTypes: string[];
    }) => {
      const formData = new FormData();
      formData.append('payload', JSON.stringify(payload));
      for (const file of files) {
        formData.append('files', file);
      }
      for (const documentType of documentTypes) {
        formData.append('documentTypes', documentType);
      }
      return getApiClient().postForm<PropertyAllocationResultDto>(
        '/property-ownership/allocate-with-documents',
        formData,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({ queryKey: ['property-owners'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      queryClient.invalidateQueries({ queryKey: ['properties', 'stats'] });
      queryClient.invalidateQueries({ queryKey: ['property'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
    },
  });
}

export function useUpdatePropertyAllocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      propertyId,
      ownerId,
      input,
    }: {
      propertyId: string;
      ownerId: string;
      input: UpdatePropertyAllocationInput;
    }) =>
      getApiClient().patch<PropertyOwnershipRecordDto>(
        `/property-ownership/properties/${propertyId}/owners/${ownerId}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({ queryKey: ['property-owners'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      queryClient.invalidateQueries({ queryKey: ['property'] });
    },
  });
}

export function useRemovePropertyAllocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      propertyId,
      ownerId,
      notes,
    }: {
      propertyId: string;
      ownerId: string;
      notes?: string;
    }) =>
      getApiClient().post<PropertyOwnershipRequestDetailDto>(
        '/property-ownership/requests/deallocation',
        { propertyId, ownerId, notes },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({ queryKey: ['property-owners'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      queryClient.invalidateQueries({ queryKey: ['property'] });
    },
  });
}

export function useSubmitPropertyTransferRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyOwnershipTransferRequestInput) =>
      getApiClient().post<PropertyOwnershipRequestDetailDto>(
        '/property-ownership/requests/transfer',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({ queryKey: ['property-owners'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      queryClient.invalidateQueries({ queryKey: ['property'] });
    },
  });
}

export function useTransferPropertyOwnership() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TransferPropertyOwnershipInput) =>
      getApiClient().post<PropertyOwnershipRequestDetailDto>(
        '/property-ownership/requests/transfer',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-ownership'] });
      queryClient.invalidateQueries({ queryKey: ['property-owners'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      queryClient.invalidateQueries({ queryKey: ['property'] });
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

export function useAssignableRoles(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['roles', 'assignable'],
    queryFn: () => getApiClient().get<RoleSummaryDto[]>('/roles/assignable'),
    enabled: canFetch,
  });
}

export function useTenantMembershipAccess(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['roles', 'memberships'],
    queryFn: () =>
      getApiClient().get<MembershipAccessMemberDto[]>('/roles/memberships'),
    enabled: canFetch,
  });
}

export function useAssignMemberRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { membershipId: string; roleId: string }) =>
      getApiClient().post<{ message: string }>(
        `/roles/memberships/${input.membershipId}/assign`,
        { roleId: input.roleId },
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['roles', 'memberships'] }),
        queryClient.invalidateQueries({ queryKey: ['auth', 'permissions'] }),
      ]);
      notifyTransactionSuccess(
        'Role assigned',
        'The member now has the selected role.',
      );
    },
    onError: (error) => {
      notifyTransactionError(
        'Could not assign role',
        error instanceof ApiError ? error.message : 'Please try again.',
      );
    },
  });
}

export function useUnassignMemberRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { membershipId: string; roleId: string }) =>
      getApiClient().delete<{ message: string }>(
        `/roles/memberships/${input.membershipId}/roles/${input.roleId}`,
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['roles', 'memberships'] }),
        queryClient.invalidateQueries({ queryKey: ['auth', 'permissions'] }),
      ]);
      notifyTransactionSuccess(
        'Role removed',
        'The role was removed from this member.',
      );
    },
    onError: (error) => {
      notifyTransactionError(
        'Could not remove role',
        error instanceof ApiError ? error.message : 'Please try again.',
      );
    },
  });
}

export function useCustomRoles(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['roles', 'custom'],
    queryFn: () => getApiClient().get<RoleSummaryDto[]>('/roles/custom'),
    enabled: canFetch,
  });
}

export function useManageableRoles(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['roles', 'manageable'],
    queryFn: () => getApiClient().get<RoleSummaryDto[]>('/roles/manageable'),
    enabled: canFetch,
  });
}

export function useAssignablePermissionCatalog(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['permissions', 'assignable'],
    queryFn: () =>
      getApiClient().get<PermissionDefinitionDto[]>('/permissions/assignable'),
    enabled: canFetch,
  });
}

export function useCreateCustomRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      name: string;
      slug: string;
      description?: string;
      permissionSlugs?: string[];
    }) => getApiClient().post<RoleSummaryDto>('/roles', input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['roles'] }),
        queryClient.invalidateQueries({ queryKey: ['auth', 'permissions'] }),
      ]);
      notifyTransactionSuccess(
        'Role created',
        'Your custom role is ready to assign.',
      );
    },
    onError: (error) => {
      notifyTransactionError(
        'Could not create role',
        error instanceof ApiError ? error.message : 'Please try again.',
      );
    },
  });
}

export function useUpdateCustomRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      roleId: string;
      name?: string;
      description?: string;
    }) => {
      const { roleId, ...body } = input;
      return getApiClient().patch<RoleSummaryDto>(`/roles/${roleId}`, body);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['roles'] });
      notifyTransactionSuccess('Role updated', 'Role details were saved.');
    },
    onError: (error) => {
      notifyTransactionError(
        'Could not update role',
        error instanceof ApiError ? error.message : 'Please try again.',
      );
    },
  });
}

export function useDeleteCustomRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roleId: string) =>
      getApiClient().delete<{ message: string }>(`/roles/${roleId}`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['roles'] }),
        queryClient.invalidateQueries({ queryKey: ['roles', 'memberships'] }),
        queryClient.invalidateQueries({ queryKey: ['auth', 'permissions'] }),
      ]);
      notifyTransactionSuccess('Role deleted', 'The custom role was removed.');
    },
    onError: (error) => {
      notifyTransactionError(
        'Could not delete role',
        error instanceof ApiError ? error.message : 'Please try again.',
      );
    },
  });
}

export function useSetRolePermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { roleId: string; permissionSlugs: string[] }) =>
      getApiClient().put<RoleSummaryDto>(`/roles/${input.roleId}/permissions`, {
        permissionSlugs: input.permissionSlugs,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['roles'] }),
        queryClient.invalidateQueries({ queryKey: ['auth', 'permissions'] }),
      ]);
      notifyTransactionSuccess(
        'Permissions saved',
        'Role permissions were updated.',
      );
    },
    onError: (error) => {
      notifyTransactionError(
        'Could not save permissions',
        error instanceof ApiError ? error.message : 'Please try again.',
      );
    },
  });
}

export function useResetRoleToDefault() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roleId: string) =>
      getApiClient().post<RoleSummaryDto>(`/roles/${roleId}/reset`, {}),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['roles'] }),
        queryClient.invalidateQueries({ queryKey: ['auth', 'permissions'] }),
      ]);
      notifyTransactionSuccess(
        'Role reset',
        'Permissions were restored to the platform default.',
      );
    },
    onError: (error) => {
      notifyTransactionError(
        'Could not reset role',
        error instanceof ApiError ? error.message : 'Please try again.',
      );
    },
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

export function useAddonAccess(slug: string, enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const addon = installed?.find((item) => item.addonSlug === slug);
  const hasAccess = addon ? isReadableAddonEntitlement(addon) : false;

  return {
    hasAccess,
    needsRenewal: Boolean(addon && !hasAccess),
    isLoading,
    addon,
  };
}

export function useHasAccountingAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasAccounting =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.ACCOUNTING &&
        isReadableAddonEntitlement(addon),
    ) ?? false;

  return { hasAccounting, isLoading };
}

export function useHasCrmAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasCrm =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.CRM &&
        isReadableAddonEntitlement(addon),
    ) ?? false;

  return { hasCrm, isLoading };
}

export function useHasHrAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasHr =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.HR && isReadableAddonEntitlement(addon),
    ) ?? false;

  return { hasHr, isLoading };
}

export function useHasLeaveAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasLeave =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.LEAVE &&
        isReadableAddonEntitlement(addon),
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

export function useLeaveMyBalances(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['leave', 'my-balances'],
    queryFn: () => getApiClient().get<LeaveBalanceDto[]>('/leave/my-balances'),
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
  params: {
    month?: number;
    year?: number;
    dateFrom?: string;
    dateTo?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params.month) searchParams.set('month', String(params.month));
  if (params.year) searchParams.set('year', String(params.year));
  if (params.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params.dateTo) searchParams.set('dateTo', params.dateTo);

  return useQuery({
    queryKey: ['leave', 'calendar', params],
    queryFn: () =>
      getApiClient().get<LeaveCalendarItemDto[]>(
        `/leave/calendar?${searchParams.toString()}`,
      ),
    enabled: canFetch,
  });
}

export function useLeavePublicHolidays(year: number, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);

  return useQuery({
    queryKey: ['leave', 'public-holidays', year],
    queryFn: () =>
      getApiClient().get<HrPublicHolidayDto[]>(
        `/leave/public-holidays?year=${year}`,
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
        isReadableAddonEntitlement(addon),
    ) ?? false;

  return { hasPayroll, isLoading };
}

export function usePayrollOverview(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['payroll', 'overview'],
    queryFn: () => getApiClient().get<PayrollOverviewDto>('/payroll/overview'),
    enabled: canFetch,
  });
}

export function usePayrollSettings(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['payroll', 'settings'],
    queryFn: () => getApiClient().get<PayrollSettingsDto>('/payroll/settings'),
    enabled: canFetch,
  });
}

export function useUpdatePayrollSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdatePayrollSettingsInput) =>
      getApiClient().patch<PayrollSettingsDto>('/payroll/settings', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll'] });
    },
  });
}

export function usePayrollRuns(
  params?: { page?: number; limit?: number; status?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.status) searchParams.set('status', params.status);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['payroll', 'runs', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PayrollRunDto>>(
        `/payroll/runs${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePayrollRun(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(id) && enabled);
  return useQuery({
    queryKey: ['payroll', 'runs', id],
    queryFn: () =>
      getApiClient().get<PayrollRunDetailDto>(`/payroll/runs/${id}`),
    enabled: canFetch,
  });
}

export function useCreatePayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePayrollRunInput) =>
      getApiClient().post<PayrollRunDto>('/payroll/runs', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll'] });
    },
  });
}

export function useProcessPayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<PayrollRunDetailDto>(
        `/payroll/runs/${id}/process`,
        {},
      ),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['payroll'] });
      queryClient.invalidateQueries({ queryKey: ['payroll', 'runs', id] });
    },
  });
}

export function useApprovePayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<PayrollRunDto>(`/payroll/runs/${id}/approve`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll'] });
    },
  });
}

export function usePayPayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<PayrollRunDto>(`/payroll/runs/${id}/pay`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll'] });
      queryClient.invalidateQueries({ queryKey: ['hr'] });
    },
  });
}

export function useCancelPayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<PayrollRunDto>(`/payroll/runs/${id}/cancel`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll'] });
      queryClient.invalidateQueries({ queryKey: ['hr'] });
    },
  });
}

export function usePayrollPayslips(
  params?: { page?: number; limit?: number; payrollRunId?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.payrollRunId)
    searchParams.set('payrollRunId', params.payrollRunId);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['payroll', 'payslips', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<HrPayslipDto>>(
        `/payroll/payslips${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePayrollTaxBands(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['payroll', 'tax-bands'],
    queryFn: () =>
      getApiClient().get<PayrollTaxBandDto[]>('/payroll/tax-bands'),
    enabled: canFetch,
  });
}

export function useCreatePayrollTaxBand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePayrollTaxBandInput) =>
      getApiClient().post<PayrollTaxBandDto>('/payroll/tax-bands', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll', 'tax-bands'] });
    },
  });
}

export function useUpdatePayrollTaxBand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePayrollTaxBandInput;
    }) =>
      getApiClient().patch<PayrollTaxBandDto>(
        `/payroll/tax-bands/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll', 'tax-bands'] });
    },
  });
}

export function useDeletePayrollTaxBand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(`/payroll/tax-bands/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll', 'tax-bands'] });
    },
  });
}

export function usePayrollTaxReliefs(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['payroll', 'tax-reliefs'],
    queryFn: () =>
      getApiClient().get<PayrollTaxReliefDto[]>('/payroll/tax-reliefs'),
    enabled: canFetch,
  });
}

export function useCreatePayrollTaxRelief() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePayrollTaxReliefInput) =>
      getApiClient().post<PayrollTaxReliefDto>('/payroll/tax-reliefs', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll', 'tax-reliefs'] });
    },
  });
}

export function useUpdatePayrollTaxRelief() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePayrollTaxReliefInput;
    }) =>
      getApiClient().patch<PayrollTaxReliefDto>(
        `/payroll/tax-reliefs/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll', 'tax-reliefs'] });
    },
  });
}

export function useDeletePayrollTaxRelief() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(`/payroll/tax-reliefs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll', 'tax-reliefs'] });
    },
  });
}

export function usePayrollStatutoryDeductions(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['payroll', 'deductions'],
    queryFn: () =>
      getApiClient().get<PayrollStatutoryDeductionDto[]>('/payroll/deductions'),
    enabled: canFetch,
  });
}

export function useCreatePayrollStatutoryDeduction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePayrollStatutoryDeductionInput) =>
      getApiClient().post<PayrollStatutoryDeductionDto>(
        '/payroll/deductions',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll', 'deductions'] });
    },
  });
}

export function useUpdatePayrollStatutoryDeduction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePayrollStatutoryDeductionInput;
    }) =>
      getApiClient().patch<PayrollStatutoryDeductionDto>(
        `/payroll/deductions/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll', 'deductions'] });
    },
  });
}

export function useDeletePayrollStatutoryDeduction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(`/payroll/deductions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll', 'deductions'] });
    },
  });
}

export function useSalaryStructures(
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
    queryKey: ['payroll', 'salary-structures', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<SalaryStructureDto>>(
        `/payroll/salary-structures${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useSalaryStructure(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(id) && enabled);
  return useQuery({
    queryKey: ['payroll', 'salary-structures', id],
    queryFn: () =>
      getApiClient().get<SalaryStructureDto>(
        `/payroll/salary-structures/${id}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateSalaryStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSalaryStructureInput) =>
      getApiClient().post<SalaryStructureDto>(
        '/payroll/salary-structures',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['payroll', 'salary-structures'],
      });
    },
  });
}

export function useUpdateSalaryStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateSalaryStructureInput;
    }) =>
      getApiClient().patch<SalaryStructureDto>(
        `/payroll/salary-structures/${id}`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({
        queryKey: ['payroll', 'salary-structures'],
      });
      queryClient.invalidateQueries({
        queryKey: ['payroll', 'salary-structures', id],
      });
    },
  });
}

export function useDeleteSalaryStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(
        `/payroll/salary-structures/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['payroll', 'salary-structures'],
      });
    },
  });
}

export function useSimulatePaye() {
  return useMutation({
    mutationFn: (input: SimulatePayeInput) =>
      getApiClient().post<{
        breakdown: NigeriaPayeBreakdownDto;
        settings: PayrollSettingsDto;
      }>('/payroll/simulate', input),
  });
}

export function usePayrollEmployees(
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
    queryKey: ['payroll', 'employees', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PayrollEmployeeOptionDto>>(
        `/payroll/employees${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePayrollGlAccounts(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['payroll', 'gl-accounts'],
    queryFn: () =>
      getApiClient().get<PayrollGlAccountDto[]>('/payroll/gl-accounts'),
    enabled: canFetch,
  });
}

export function useHasMediaAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasMedia =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.MEDIA &&
        isReadableAddonEntitlement(addon),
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

export function usePostProjectExpenseToLedger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (expenseId: string) =>
      getApiClient().post<AccountingJournalEntryDto>(
        `/accounting/journal/projects/expenses/${expenseId}/post`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['projects', 'finance'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'postings'],
      });
    },
  });
}

export function usePostProjectIncomeToLedger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (incomeId: string) =>
      getApiClient().post<AccountingJournalEntryDto>(
        `/accounting/journal/projects/incomes/${incomeId}/post`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['projects', 'finance'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'postings'],
      });
    },
  });
}

export function usePostPayrollRunToLedger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (runId: string) =>
      getApiClient().post<AccountingJournalEntryDto>(
        `/accounting/journal/payroll/runs/${runId}/post`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['payroll', 'runs'] });
      await queryClient.invalidateQueries({
        queryKey: ['payroll', 'overview'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'journal'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'postings'],
      });
    },
  });
}

export function usePostLeasePaymentToLedger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (paymentId: string) =>
      getApiClient().post<AccountingJournalEntryDto>(
        `/accounting/journal/leases/payments/${paymentId}/post`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['leases'] });
      await queryClient.invalidateQueries({ queryKey: ['lease-payments'] });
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
    sourceType?:
      | 'crm_invoice'
      | 'crm_payment'
      | 'project_expense'
      | 'project_income';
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
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['marketplace'] }),
        queryClient.refetchQueries({ queryKey: ['auth', 'permissions'] }),
      ]);
    },
  });
}

export function useActivateAddon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) =>
      getApiClient().post(`/marketplace/addons/${slug}/activate`),
    onSuccess: async (_data, slug) => {
      queueAddonTour(slug);
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['marketplace'] }),
        queryClient.refetchQueries({ queryKey: ['auth', 'permissions'] }),
      ]);
    },
  });
}

export function useDeactivateAddon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) =>
      getApiClient().post(`/marketplace/addons/${slug}/deactivate`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['marketplace'] }),
        queryClient.refetchQueries({ queryKey: ['auth', 'permissions'] }),
      ]);
    },
  });
}

export function useUninstallAddon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) =>
      getApiClient().delete(`/marketplace/addons/${slug}`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['marketplace'] }),
        queryClient.refetchQueries({ queryKey: ['auth', 'permissions'] }),
      ]);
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
        termMonths: input.termMonths ?? 1,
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing'] });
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
    const config = asRecord(obj['settings']);
    return {
      ...emptyTenantSettings(),
      profile: {
        legalName: asOptionalString(asRecord(config['profile'])['legalName']),
        supportEmail: asOptionalString(
          asRecord(config['profile'])['supportEmail'],
        ),
        supportPhone: asOptionalString(
          asRecord(config['profile'])['supportPhone'],
        ),
        websiteUrl: asOptionalString(asRecord(config['profile'])['websiteUrl']),
        address: asOptionalString(asRecord(config['profile'])['address']),
        timezone: asOptionalString(asRecord(config['profile'])['timezone']),
      },
      seo: {
        metaTitle: asOptionalString(asRecord(config['seo'])['metaTitle']),
        metaDescription: asOptionalString(
          asRecord(config['seo'])['metaDescription'],
        ),
        keywords: asOptionalString(asRecord(config['seo'])['keywords']),
        ogImageUrl: asOptionalString(asRecord(config['seo'])['ogImageUrl']),
        allowIndexing:
          typeof asRecord(config['seo'])['allowIndexing'] === 'boolean'
            ? (asRecord(config['seo'])['allowIndexing'] as boolean)
            : true,
      },
    };
  }

  const branding = asRecord(obj['branding']);
  const profile = asRecord(obj['profile']);
  const seo = asRecord(obj['seo']);
  const payments = asRecord(obj['payments']);

  return {
    name: asOptionalString(obj['name']) ?? '',
    slug: asOptionalString(obj['slug']) ?? '',
    branding: {
      tagline: asOptionalString(branding['tagline']),
      primaryColor: asOptionalString(branding['primaryColor']),
      logoUrl: asOptionalString(branding['logoUrl']),
      faviconUrl: asOptionalString(branding['faviconUrl']),
    },
    profile: {
      legalName: asOptionalString(profile['legalName']),
      supportEmail: asOptionalString(profile['supportEmail']),
      supportPhone: asOptionalString(profile['supportPhone']),
      websiteUrl: asOptionalString(profile['websiteUrl']),
      address: asOptionalString(profile['address']),
      timezone: asOptionalString(profile['timezone']),
    },
    seo: {
      metaTitle: asOptionalString(seo['metaTitle']),
      metaDescription: asOptionalString(seo['metaDescription']),
      keywords: asOptionalString(seo['keywords']),
      ogImageUrl: asOptionalString(seo['ogImageUrl']),
      allowIndexing:
        typeof seo['allowIndexing'] === 'boolean'
          ? (seo['allowIndexing'] as boolean)
          : true,
    },
    payments: {
      enabled:
        typeof payments['enabled'] === 'boolean'
          ? (payments['enabled'] as boolean)
          : false,
      paystackPublicKey: asOptionalString(payments['paystackPublicKey']),
      hasSecretKey:
        typeof payments['hasSecretKey'] === 'boolean'
          ? (payments['hasSecretKey'] as boolean)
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
              tagline: asOptionalString(branding['tagline']),
              primaryColor: asOptionalString(branding['primaryColor']),
              logoUrl: asOptionalString(branding['logoUrl']),
              faviconUrl: asOptionalString(branding['faviconUrl']),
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

export function useCrmContactStats(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['crm', 'contacts', 'stats'],
    queryFn: () =>
      getApiClient().get<CrmContactStatsDto>('/crm/contacts/stats'),
    enabled: canFetch,
    retry: 1,
  });
}

export function useCrmContactStatsDisplay(enabled = true) {
  const statsQuery = useCrmContactStats(enabled);
  const useFallback =
    statsQuery.isError ||
    (!statsQuery.isLoading && statsQuery.isFetched && statsQuery.data == null);

  const { data: allContacts } = useCrmContacts(
    { page: 1, limit: 1 },
    enabled && useFallback,
  );
  const { data: clientContacts } = useCrmContacts(
    { page: 1, limit: 1, type: 'client' },
    enabled && useFallback,
  );
  const { data: leadContacts } = useCrmContacts(
    { page: 1, limit: 1, type: 'lead' },
    enabled && useFallback,
  );
  const { data: vendorContacts } = useCrmContacts(
    { page: 1, limit: 1, type: 'vendor' },
    enabled && useFallback,
  );
  const { data: otherContacts } = useCrmContacts(
    { page: 1, limit: 1, type: 'other' },
    enabled && useFallback,
  );
  const { data: sampleContacts } = useCrmContacts(
    { page: 1, limit: 100 },
    enabled && useFallback,
  );

  const stats = useMemo((): CrmContactStatsDto | undefined => {
    if (statsQuery.data) {
      return statsQuery.data;
    }
    if (!useFallback || !allContacts?.meta) {
      return undefined;
    }

    const rows = sampleContacts?.data ?? [];
    return {
      totalContacts: allContacts.meta.total,
      clientCount: clientContacts?.meta.total ?? 0,
      leadCount: leadContacts?.meta.total ?? 0,
      vendorCount: vendorContacts?.meta.total ?? 0,
      otherCount: otherContacts?.meta.total ?? 0,
      withLeads: rows.filter((contact) => contact.leadCount > 0).length,
      withCompany: rows.filter((contact) => Boolean(contact.company?.trim()))
        .length,
    };
  }, [
    statsQuery.data,
    useFallback,
    allContacts,
    clientContacts,
    leadContacts,
    vendorContacts,
    otherContacts,
    sampleContacts,
  ]);

  return {
    data: stats,
    isLoading:
      statsQuery.isLoading ||
      (useFallback &&
        (!allContacts ||
          !clientContacts ||
          !leadContacts ||
          !vendorContacts ||
          !otherContacts ||
          !sampleContacts)),
    isError: statsQuery.isError && !stats,
  };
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

export function useArchiveCrmContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<{ message: string }>(`/crm/contacts/${id}/archive`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

/** @deprecated Use useArchiveCrmContact */
export const useDeleteCrmContact = useArchiveCrmContact;

export function useCrmContactDocuments(contactId: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(contactId) && enabled);
  return useQuery({
    queryKey: ['crm', 'contact', contactId, 'documents'],
    queryFn: () =>
      getApiClient().get<{ documents: CrmContactDocumentDto[] }>(
        `/crm/contacts/${contactId}/documents`,
      ),
    enabled: canFetch,
    select: (data) => data.documents,
  });
}

export function useUploadCrmContactDocuments() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      contactId,
      files,
      documentTypes,
    }: {
      contactId: string;
      files: File[];
      documentTypes: string[];
    }) => {
      const formData = new FormData();
      for (const file of files) {
        formData.append('files', file);
      }
      for (const documentType of documentTypes) {
        formData.append('documentTypes', documentType);
      }
      return getApiClient().postForm<CrmContactDocumentDto[]>(
        `/crm/contacts/${contactId}/documents`,
        formData,
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['crm', 'contact', variables.contactId, 'documents'],
      });
      queryClient.invalidateQueries({
        queryKey: ['crm', 'contact', variables.contactId],
      });
    },
  });
}

export function useUploadCrmContactProfilePicture() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ contactId, file }: { contactId: string; file: File }) => {
      const formData = new FormData();
      formData.append('file', file);
      return getApiClient().postForm<{ profilePictureUrl: string | null }>(
        `/crm/contacts/${contactId}/profile-picture`,
        formData,
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['crm', 'contact', variables.contactId],
      });
    },
  });
}

export async function downloadCrmContactDocument(documentId: string) {
  const payload = await getApiClient().get<{
    file: string;
    fileName: string;
    contentType: string;
  }>(`/crm/contacts/documents/${documentId}/download`);

  const binary = atob(payload.file);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  const blob = new Blob([bytes], { type: payload.contentType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = payload.fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function useBulkImportCrmContacts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BulkImportCrmContactsInput) =>
      getApiClient().post<BulkImportResultDto>('/crm/contacts/import', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'contacts'] });
      queryClient.invalidateQueries({ queryKey: ['crm', 'stats'] });
    },
  });
}

export function useBulkImportProperties() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BulkImportPropertiesInput) =>
      getApiClient().post<BulkImportResultDto>('/properties/import', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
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

export function useCrmPipelineBoard(
  params?: { limit?: number },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['crm', 'leads', 'pipeline', params],
    queryFn: () =>
      getApiClient().get<CrmPipelineColumnDto[]>(
        `/crm/leads/pipeline${query ? `?${query}` : ''}`,
      ),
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

export function useArchiveCrmInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<{ message: string }>(`/crm/invoices/${id}/archive`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'invoices'] });
    },
  });
}

/** @deprecated Use useArchiveCrmInvoice */
export const useDeleteCrmInvoice = useArchiveCrmInvoice;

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

export function useHrAttendanceToday(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['hr', 'attendance', 'today'],
    queryFn: () =>
      getApiClient().get<HrAttendanceTodayDto>('/hr/attendance/today'),
    enabled: canFetch,
    refetchInterval: 60_000,
  });
}

export function useHrAttendanceOverview(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['hr', 'attendance', 'overview'],
    queryFn: () =>
      getApiClient().get<HrAttendanceOverviewDto>('/hr/attendance/overview'),
    enabled: canFetch,
    refetchInterval: 60_000,
  });
}

export function useHrAttendanceEntries(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    employeeId?: string;
    departmentId?: string;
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
  if (params?.employeeId) searchParams.set('employeeId', params.employeeId);
  if (params?.departmentId)
    searchParams.set('departmentId', params.departmentId);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['hr', 'attendance', 'entries', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<HrAttendanceEntryDto>>(
        `/hr/attendance/entries${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export async function downloadHrAttendanceExport(params: {
  format: 'pdf' | 'xlsx';
  status?: string;
  employeeId?: string;
  departmentId?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}) {
  const searchParams = new URLSearchParams({ format: params.format });
  if (params.status) searchParams.set('status', params.status);
  if (params.employeeId) searchParams.set('employeeId', params.employeeId);
  if (params.departmentId)
    searchParams.set('departmentId', params.departmentId);
  if (params.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params.dateTo) searchParams.set('dateTo', params.dateTo);
  if (params.search) searchParams.set('search', params.search);

  try {
    const data = await getApiClient().get<{
      file: string;
      filename: string;
      contentType: string;
    }>(`/hr/attendance/export?${searchParams.toString()}`);

    const binary = atob(data.file);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    const blob = new Blob([bytes], { type: data.contentType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = data.filename;
    anchor.click();
    URL.revokeObjectURL(url);

    notifyTransactionSuccess(
      'Attendance exported',
      params.format === 'pdf'
        ? 'Your attendance PDF has been saved.'
        : 'Your attendance Excel file has been saved.',
    );
  } catch (error) {
    notifyTransactionError(
      'Export failed',
      error instanceof ApiError
        ? error.message
        : 'Could not export attendance records. Please try again.',
    );
    throw error;
  }
}

export function useHrClockIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      getApiClient().post<HrClockActionDto>('/hr/attendance/clock-in', {}),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'attendance', 'today'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'attendance', 'overview'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'attendance', 'entries'],
      });
    },
  });
}

export function useHrClockOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      getApiClient().post<HrClockActionDto>('/hr/attendance/clock-out', {}),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'attendance', 'today'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'attendance', 'overview'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'attendance', 'entries'],
      });
    },
  });
}

export function useHrAttendanceSettings(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['hr', 'attendance', 'settings'],
    queryFn: () =>
      getApiClient().get<HrAttendanceSettingsDto>('/hr/attendance/settings'),
    enabled: canFetch,
  });
}

export function useUpdateHrAttendanceSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<HrAttendanceSettingsDto>) =>
      getApiClient().patch<HrAttendanceSettingsDto>(
        '/hr/attendance/settings',
        body,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'attendance', 'settings'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'attendance', 'today'],
      });
    },
  });
}

export function useTimesheetOverview(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['timesheet', 'overview'],
    queryFn: () =>
      getApiClient().get<TimesheetOverviewDto>('/timesheet/overview'),
    enabled: canFetch,
  });
}

export function useTimesheetPeriod(
  params?: { periodStart?: string; employeeId?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.periodStart) searchParams.set('periodStart', params.periodStart);
  if (params?.employeeId) searchParams.set('employeeId', params.employeeId);
  const query = searchParams.toString();
  return useQuery({
    queryKey: ['timesheet', 'period', params?.periodStart, params?.employeeId],
    queryFn: () =>
      getApiClient().get<TimesheetPeriodDetailDto>(
        `/timesheet/period${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useTimesheetPeriods(
  params?: {
    scope?: 'mine' | 'team' | 'all';
    status?: string;
    employeeId?: string;
    periodStart?: string;
    page?: number;
    pageSize?: number;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.scope) searchParams.set('scope', params.scope);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.employeeId) searchParams.set('employeeId', params.employeeId);
  if (params?.periodStart) searchParams.set('periodStart', params.periodStart);
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.pageSize) searchParams.set('pageSize', String(params.pageSize));
  const query = searchParams.toString();
  return useQuery({
    queryKey: ['timesheet', 'periods', params],
    queryFn: () =>
      getApiClient().get<{
        items: TimesheetPeriodListItemDto[];
        total: number;
        page: number;
        pageSize: number;
      }>(`/timesheet/periods${query ? `?${query}` : ''}`),
    enabled: canFetch,
  });
}

export function useSubmitTimesheetPeriod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      periodId,
      employeeNote,
    }: {
      periodId: string;
      employeeNote?: string | null;
    }) =>
      getApiClient().post<TimesheetPeriodDetailDto>(
        `/timesheet/periods/${periodId}/submit`,
        { employeeNote },
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['timesheet'] });
    },
  });
}

export function useReviewTimesheetPeriod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      periodId,
      decision,
      reviewNote,
    }: {
      periodId: string;
      decision: 'approved' | 'rejected';
      reviewNote?: string | null;
    }) =>
      getApiClient().post<TimesheetPeriodDetailDto>(
        `/timesheet/periods/${periodId}/review`,
        { decision, reviewNote },
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['timesheet'] });
    },
  });
}

export function useLockTimesheetPeriod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (periodId: string) =>
      getApiClient().post<TimesheetPeriodDetailDto>(
        `/timesheet/periods/${periodId}/lock`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['timesheet'] });
    },
  });
}

export function useReopenTimesheetPeriod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (periodId: string) =>
      getApiClient().post<TimesheetPeriodDetailDto>(
        `/timesheet/periods/${periodId}/reopen`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['timesheet'] });
    },
  });
}

export function useTimesheetEntries(
  params?: {
    employeeId?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.employeeId) searchParams.set('employeeId', params.employeeId);
  if (params?.from) searchParams.set('from', params.from);
  if (params?.to) searchParams.set('to', params.to);
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.pageSize) searchParams.set('pageSize', String(params.pageSize));
  const query = searchParams.toString();
  return useQuery({
    queryKey: ['timesheet', 'entries', params],
    queryFn: () =>
      getApiClient().get<{
        items: TimesheetEntryDto[];
        total: number;
        page: number;
        pageSize: number;
      }>(`/timesheet/entries${query ? `?${query}` : ''}`),
    enabled: canFetch,
  });
}

export function useCreateTimesheetManualEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      employeeId?: string;
      workDate: string;
      startAt: string;
      endAt: string;
      breakMinutes?: number;
      note?: string | null;
    }) => getApiClient().post('/timesheet/entries/manual', body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['timesheet'] });
      await queryClient.invalidateQueries({ queryKey: ['hr', 'attendance'] });
    },
  });
}

export function useTimesheetSettings(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['timesheet', 'settings'],
    queryFn: () =>
      getApiClient().get<TimesheetSettingsDto>('/timesheet/settings'),
    enabled: canFetch,
  });
}

export function useUpdateTimesheetSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<TimesheetSettingsDto>) =>
      getApiClient().patch<TimesheetSettingsDto>('/timesheet/settings', body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['timesheet'] });
    },
  });
}

export function useTimesheetReport(
  params: { from: string; to: string; departmentId?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(
    enabled && Boolean(params.from && params.to),
  );
  const searchParams = new URLSearchParams({
    from: params.from,
    to: params.to,
  });
  if (params.departmentId)
    searchParams.set('departmentId', params.departmentId);
  return useQuery({
    queryKey: ['timesheet', 'reports', params],
    queryFn: () =>
      getApiClient().get<TimesheetReportDto>(
        `/timesheet/reports?${searchParams.toString()}`,
      ),
    enabled: canFetch,
  });
}

export function useReportsOverview(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['reports', 'overview'],
    queryFn: () => getApiClient().get<ReportsOverviewDto>('/reports/overview'),
    enabled: canFetch,
  });
}

export function useReportsAnalytics(
  params: { dateFrom: string; dateTo: string; modules?: string[] },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(
    enabled && Boolean(params.dateFrom && params.dateTo),
  );
  const searchParams = new URLSearchParams({
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
  });
  if (params.modules?.length) {
    searchParams.set('modules', params.modules.join(','));
  }
  return useQuery({
    queryKey: ['reports', 'analytics', params],
    queryFn: () =>
      getApiClient().get<ReportsAnalyticsDto>(
        `/reports/analytics?${searchParams.toString()}`,
      ),
    enabled: canFetch,
  });
}

export function useReportsDetail(
  params: {
    module: string;
    dateFrom: string;
    dateTo: string;
    status?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(
    enabled && Boolean(params.module && params.dateFrom && params.dateTo),
  );
  const searchParams = new URLSearchParams({
    module: params.module,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
    page: String(params.page ?? 1),
    pageSize: String(params.pageSize ?? 50),
  });
  if (params.status) searchParams.set('status', params.status);
  if (params.search?.trim()) searchParams.set('search', params.search.trim());

  return useQuery({
    queryKey: ['reports', 'detail', params],
    queryFn: () =>
      getApiClient().get<ReportsDetailDto>(
        `/reports/detail?${searchParams.toString()}`,
      ),
    enabled: canFetch,
  });
}

export async function downloadTenantReportExport(params: {
  format: 'pdf' | 'xlsx';
  mode?: 'overview' | 'detail';
  dateFrom: string;
  dateTo: string;
  modules?: string[];
  module?: string;
  status?: string;
  search?: string;
}) {
  try {
    const data = await getApiClient().post<{
      file: string;
      filename: string;
      contentType: string;
    }>('/reports/export', {
      format: params.format,
      mode: params.mode ?? 'overview',
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      modules: params.modules,
      module: params.module,
      status: params.status,
      search: params.search,
    });

    const binary = atob(data.file);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    const blob = new Blob([bytes], { type: data.contentType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = data.filename;
    anchor.click();
    URL.revokeObjectURL(url);

    notifyTransactionSuccess(
      'Report exported',
      params.format === 'pdf'
        ? 'Your PDF report has been saved.'
        : 'Your Excel report has been saved.',
    );
  } catch (error) {
    notifyTransactionError(
      'Export failed',
      error instanceof ApiError
        ? error.message
        : 'Could not export the report. Please try again.',
    );
    throw error;
  }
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
      await queryClient.invalidateQueries({
        queryKey: ['leave', 'public-holidays'],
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
      await queryClient.invalidateQueries({
        queryKey: ['leave', 'public-holidays'],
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
      await queryClient.invalidateQueries({
        queryKey: ['leave', 'public-holidays'],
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

export function useMyHrEmployeeProfile(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['hr', 'employees', 'me', 'profile'],
    queryFn: () =>
      getApiClient().get<HrEmployeeProfileDto | null>(
        '/hr/employees/me/profile',
      ),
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
  params?: {
    page?: number;
    limit?: number;
    folderId?: string | null;
    search?: string;
    mimeCategory?: string;
    uploadedFrom?: string;
    uploadedTo?: string;
    sortBy?: string;
    sortOrder?: string;
    unlockToken?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(Boolean(employeeId) && enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.folderId) searchParams.set('folderId', params.folderId);
  if (params?.search) searchParams.set('search', params.search);
  if (params?.mimeCategory && params.mimeCategory !== 'all') {
    searchParams.set('mimeCategory', params.mimeCategory);
  }
  if (params?.uploadedFrom) {
    searchParams.set('uploadedFrom', params.uploadedFrom);
  }
  if (params?.uploadedTo) {
    searchParams.set('uploadedTo', params.uploadedTo);
  }
  if (params?.sortBy) {
    searchParams.set('sortBy', params.sortBy);
  }
  if (params?.sortOrder) {
    searchParams.set('sortOrder', params.sortOrder);
  }
  if (params?.unlockToken) {
    searchParams.set('unlockToken', params.unlockToken);
  }
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['media', 'employees', employeeId, params],
    queryFn: () =>
      getApiClient().get<HrEmployeeMediaListingDto>(
        `/media/employees/${employeeId}${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useSharedEmployeeMedia(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);

  return useQuery({
    queryKey: ['media', 'shared-with-me'],
    queryFn: () =>
      getApiClient().get<TenantMediaShareDto[]>('/media/shared-with-me'),
    enabled: canFetch,
  });
}

export function useSharedEmployeeLibraryItems(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);

  return useQuery({
    queryKey: ['media', 'employee-shared-with-me'],
    queryFn: () =>
      getApiClient().get<HrEmployeeMediaShareDto[]>(
        '/media/employee-shared-with-me',
      ),
    enabled: canFetch,
  });
}

export function useTenantMedia(
  params?: {
    page?: number;
    limit?: number;
    folderId?: string | null;
    search?: string;
    mimeCategory?: string;
    uploadedFrom?: string;
    uploadedTo?: string;
    sortBy?: string;
    sortOrder?: string;
    unlockToken?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.folderId) searchParams.set('folderId', params.folderId);
  if (params?.search) searchParams.set('search', params.search);
  if (params?.mimeCategory && params.mimeCategory !== 'all') {
    searchParams.set('mimeCategory', params.mimeCategory);
  }
  if (params?.uploadedFrom) {
    searchParams.set('uploadedFrom', params.uploadedFrom);
  }
  if (params?.uploadedTo) {
    searchParams.set('uploadedTo', params.uploadedTo);
  }
  if (params?.sortBy) {
    searchParams.set('sortBy', params.sortBy);
  }
  if (params?.sortOrder) {
    searchParams.set('sortOrder', params.sortOrder);
  }
  if (params?.unlockToken) {
    searchParams.set('unlockToken', params.unlockToken);
  }
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['media', 'storage', params],
    queryFn: () =>
      getApiClient().get<HrEmployeeMediaListingDto>(
        `/media/storage${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useMediaShareTargets(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);

  return useQuery({
    queryKey: ['media', 'storage', 'share-targets'],
    queryFn: () =>
      getApiClient().get<MediaShareTargetDto[]>('/media/storage/share-targets'),
    enabled: canFetch,
  });
}

function invalidateTenantMedia(queryClient: ReturnType<typeof useQueryClient>) {
  return queryClient.invalidateQueries({ queryKey: ['media', 'storage'] });
}

export function useCreateTenantMediaFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { name: string; parentId?: string | null }) =>
      getApiClient().post<HrEmployeeMediaFolderDto>(
        '/media/storage/folders',
        input,
      ),
    onSuccess: async () => {
      await invalidateTenantMedia(queryClient);
    },
  });
}

export function useUploadTenantMediaFiles() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      files: File[];
      folderId?: string | null;
      fileNames?: string[];
      onUploadProgress?: (percent: number) => void;
    }) => {
      const formData = new FormData();
      for (const file of input.files) {
        formData.append('files', file);
      }
      if (input.fileNames?.length) {
        formData.append('fileNames', JSON.stringify(input.fileNames));
      }
      const params = new URLSearchParams();
      if (input.folderId) {
        params.set('folderId', input.folderId);
      }
      const query = params.toString();
      return getApiClient().postForm<HrEmployeeMediaFileDto[]>(
        `/media/storage/files${query ? `?${query}` : ''}`,
        formData,
        { onUploadProgress: input.onUploadProgress },
      );
    },
    onSuccess: async () => {
      await invalidateTenantMedia(queryClient);
    },
  });
}

export function useDeleteTenantMediaFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (folderId: string) =>
      getApiClient().delete<{ message: string }>(
        `/media/storage/folders/${folderId}`,
      ),
    onSuccess: async () => {
      await invalidateTenantMedia(queryClient);
    },
  });
}

export function useDeleteTenantMediaFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (fileId: string) =>
      getApiClient().delete<{ message: string }>(
        `/media/storage/files/${fileId}`,
      ),
    onSuccess: async () => {
      await invalidateTenantMedia(queryClient);
    },
  });
}

export function useLockTenantMediaFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { folderId: string; pin: string }) =>
      getApiClient().post<{ message: string }>(
        `/media/storage/folders/${input.folderId}/lock`,
        { pin: input.pin },
      ),
    onSuccess: async () => {
      await invalidateTenantMedia(queryClient);
    },
  });
}

export function useUnlockTenantMediaFolder() {
  return useMutation({
    mutationFn: (input: {
      folderId: string;
      pin: string;
      unlockToken?: string;
    }) => {
      const query = input.unlockToken
        ? `?unlockToken=${encodeURIComponent(input.unlockToken)}`
        : '';
      return getApiClient().post<MediaUnlockResponseDto>(
        `/media/storage/folders/${input.folderId}/unlock${query}`,
        { pin: input.pin },
      );
    },
  });
}

export function useLockTenantMediaFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { fileId: string; pin: string }) =>
      getApiClient().post<{ message: string }>(
        `/media/storage/files/${input.fileId}/lock`,
        { pin: input.pin },
      ),
    onSuccess: async () => {
      await invalidateTenantMedia(queryClient);
    },
  });
}

export function useUnlockTenantMediaFile() {
  return useMutation({
    mutationFn: (input: {
      fileId: string;
      pin: string;
      unlockToken?: string;
    }) => {
      const query = input.unlockToken
        ? `?unlockToken=${encodeURIComponent(input.unlockToken)}`
        : '';
      return getApiClient().post<MediaUnlockResponseDto>(
        `/media/storage/files/${input.fileId}/unlock${query}`,
        { pin: input.pin },
      );
    },
  });
}

export function useRemoveTenantMediaFolderLock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (folderId: string) =>
      getApiClient().delete<{ message: string }>(
        `/media/storage/folders/${folderId}/lock`,
      ),
    onSuccess: async () => {
      await invalidateTenantMedia(queryClient);
    },
  });
}

export function useRemoveTenantMediaFileLock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (fileId: string) =>
      getApiClient().delete<{ message: string }>(
        `/media/storage/files/${fileId}/lock`,
      ),
    onSuccess: async () => {
      await invalidateTenantMedia(queryClient);
    },
  });
}

export function useCreateTenantMediaShare() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      sharedWithMembershipId?: string;
      sharedWithEmployeeId?: string;
      folderId?: string;
      fileId?: string;
    }) =>
      getApiClient().post<TenantMediaShareDto>('/media/storage/shares', input),
    onSuccess: async () => {
      await Promise.all([
        invalidateTenantMedia(queryClient),
        queryClient.invalidateQueries({
          queryKey: ['media', 'shared-with-me'],
        }),
      ]);
    },
  });
}

export function useTenantMediaShares(
  input: { folderId?: string; fileId?: string } | null,
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(input));

  return useQuery({
    queryKey: ['media', 'storage', 'shares', input],
    queryFn: () => {
      const params = new URLSearchParams();
      if (input?.folderId) {
        params.set('folderId', input.folderId);
      }
      if (input?.fileId) {
        params.set('fileId', input.fileId);
      }
      const query = params.toString();
      return getApiClient().get<TenantMediaShareDto[]>(
        `/media/storage/shares${query ? `?${query}` : ''}`,
      );
    },
    enabled: canFetch,
  });
}

export function useDeleteTenantMediaShare() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (shareId: string) =>
      getApiClient().delete<{ message: string }>(
        `/media/storage/shares/${shareId}`,
      ),
    onSuccess: async () => {
      await Promise.all([
        invalidateTenantMedia(queryClient),
        queryClient.invalidateQueries({
          queryKey: ['media', 'storage', 'shares'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['media', 'shared-with-me'],
        }),
      ]);
    },
  });
}

export function useMediaLibraries(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);

  return useQuery({
    queryKey: ['media', 'libraries'],
    queryFn: () =>
      getApiClient().get<MediaLibraryEmployeeDto[]>('/media/libraries'),
    enabled: canFetch,
  });
}

export function useEmployeeMediaShares(employeeId: string, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(employeeId) && enabled);

  return useQuery({
    queryKey: ['media', 'employees', employeeId, 'shares'],
    queryFn: () =>
      getApiClient().get<HrEmployeeMediaShareDto[]>(
        `/media/employees/${employeeId}/shares`,
      ),
    enabled: canFetch,
  });
}

function invalidateEmployeeMedia(
  queryClient: ReturnType<typeof useQueryClient>,
  employeeId: string,
) {
  return queryClient.invalidateQueries({
    queryKey: ['media', 'employees', employeeId],
  });
}

export function useCreateEmployeeMediaFolder(employeeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { name: string; parentId?: string | null }) =>
      getApiClient().post<HrEmployeeMediaFolderDto>(
        `/media/employees/${employeeId}/folders`,
        input,
      ),
    onSuccess: async () => {
      await invalidateEmployeeMedia(queryClient, employeeId);
    },
  });
}

export function useUploadEmployeeMediaFiles(employeeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { files: File[]; folderId?: string | null }) => {
      const formData = new FormData();
      for (const file of input.files) {
        formData.append('files', file);
      }
      const query = input.folderId ? `?folderId=${input.folderId}` : '';
      return getApiClient().postForm<HrEmployeeMediaFileDto[]>(
        `/media/employees/${employeeId}/files${query}`,
        formData,
      );
    },
    onSuccess: async () => {
      await invalidateEmployeeMedia(queryClient, employeeId);
    },
  });
}

export function useDeleteEmployeeMediaFolder(employeeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (folderId: string) =>
      getApiClient().delete<{ message: string }>(
        `/media/employees/${employeeId}/folders/${folderId}`,
      ),
    onSuccess: async () => {
      await invalidateEmployeeMedia(queryClient, employeeId);
    },
  });
}

export function useDeleteEmployeeMediaFile(employeeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (fileId: string) =>
      getApiClient().delete<{ message: string }>(
        `/media/employees/${employeeId}/files/${fileId}`,
      ),
    onSuccess: async () => {
      await invalidateEmployeeMedia(queryClient, employeeId);
    },
  });
}

export function useLockEmployeeMediaFolder(employeeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { folderId: string; pin: string }) =>
      getApiClient().post<{ message: string }>(
        `/media/employees/${employeeId}/folders/${input.folderId}/lock`,
        { pin: input.pin },
      ),
    onSuccess: async () => {
      await invalidateEmployeeMedia(queryClient, employeeId);
    },
  });
}

export function useUnlockEmployeeMediaFolder(employeeId: string) {
  return useMutation({
    mutationFn: (input: {
      folderId: string;
      pin: string;
      unlockToken?: string;
    }) => {
      const query = input.unlockToken
        ? `?unlockToken=${encodeURIComponent(input.unlockToken)}`
        : '';
      return getApiClient().post<MediaUnlockResponseDto>(
        `/media/employees/${employeeId}/folders/${input.folderId}/unlock${query}`,
        { pin: input.pin },
      );
    },
  });
}

export function useLockEmployeeMediaFile(employeeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { fileId: string; pin: string }) =>
      getApiClient().post<{ message: string }>(
        `/media/employees/${employeeId}/files/${input.fileId}/lock`,
        { pin: input.pin },
      ),
    onSuccess: async () => {
      await invalidateEmployeeMedia(queryClient, employeeId);
    },
  });
}

export function useUnlockEmployeeMediaFile(employeeId: string) {
  return useMutation({
    mutationFn: (input: {
      fileId: string;
      pin: string;
      unlockToken?: string;
    }) => {
      const query = input.unlockToken
        ? `?unlockToken=${encodeURIComponent(input.unlockToken)}`
        : '';
      return getApiClient().post<MediaUnlockResponseDto>(
        `/media/employees/${employeeId}/files/${input.fileId}/unlock${query}`,
        { pin: input.pin },
      );
    },
  });
}

export function useRemoveEmployeeMediaFolderLock(employeeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (folderId: string) =>
      getApiClient().delete<{ message: string }>(
        `/media/employees/${employeeId}/folders/${folderId}/lock`,
      ),
    onSuccess: async () => {
      await invalidateEmployeeMedia(queryClient, employeeId);
    },
  });
}

export function useRemoveEmployeeMediaFileLock(employeeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (fileId: string) =>
      getApiClient().delete<{ message: string }>(
        `/media/employees/${employeeId}/files/${fileId}/lock`,
      ),
    onSuccess: async () => {
      await invalidateEmployeeMedia(queryClient, employeeId);
    },
  });
}

export function useCreateEmployeeMediaShare(employeeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      sharedWithEmployeeId: string;
      folderId?: string | null;
      fileId?: string | null;
    }) =>
      getApiClient().post<HrEmployeeMediaShareDto>(
        `/media/employees/${employeeId}/shares`,
        input,
      ),
    onSuccess: async () => {
      await Promise.all([
        invalidateEmployeeMedia(queryClient, employeeId),
        queryClient.invalidateQueries({
          queryKey: ['media', 'shared-with-me'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['media', 'employee-shared-with-me'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['media', 'employees', employeeId, 'shares'],
        }),
      ]);
    },
  });
}

export function useDeleteEmployeeMediaShare(employeeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (shareId: string) =>
      getApiClient().delete<{ message: string }>(
        `/media/employees/${employeeId}/shares/${shareId}`,
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['media', 'employees', employeeId, 'shares'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['media', 'shared-with-me'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['media', 'employee-shared-with-me'],
        }),
      ]);
    },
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

export async function downloadHrEmployeePayslipPdf(
  employeeId: string,
  payslipId: string,
) {
  try {
    const data = await getApiClient().get<{
      pdf: string;
      filename: string;
      contentType: string;
    }>(`/hr/employees/${employeeId}/payslips/${payslipId}/pdf`);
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
      'Payslip downloaded',
      'Your payslip PDF has been saved.',
    );
  } catch (error) {
    notifyTransactionError(
      'Payslip download failed',
      error instanceof ApiError
        ? error.message
        : 'Could not download the payslip PDF. Please try again.',
    );
    throw error;
  }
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
      await queryClient.invalidateQueries({
        queryKey: ['hr', 'employees', 'me', 'profile'],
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

export function useHasProjectsAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasProjects =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.PROJECTS &&
        isReadableAddonEntitlement(addon),
    ) ?? false;

  return { hasProjects, isLoading };
}

export function useHasPropertiesAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasProperties =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.PROPERTIES &&
        isReadableAddonEntitlement(addon),
    ) ?? false;

  return { hasProperties, isLoading };
}

export function useHasAgentsAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasAgents =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.AGENTS &&
        isReadableAddonEntitlement(addon),
    ) ?? false;

  return { hasAgents, isLoading };
}

export function useAgentsOverview(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['agents', 'overview'],
    queryFn: () =>
      getApiClient().get<PropertyAgentOverviewDto>('/agents/overview'),
    enabled: canFetch,
  });
}

export function usePropertyAgents(
  params?: { page?: number; limit?: number; search?: string; status?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['agents', 'list', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyAgentDto>>(
        `/agents${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function usePropertyAgentsAll(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['agents', 'all'],
    queryFn: () => getApiClient().get<PropertyAgentDto[]>('/agents/all'),
    enabled: canFetch,
  });
}

export function usePropertyAgent(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(id) && enabled);
  return useQuery({
    queryKey: ['agents', id],
    queryFn: () => getApiClient().get<PropertyAgentDto>(`/agents/${id}`),
    enabled: canFetch,
  });
}

export function usePropertyAgentProfile(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(id) && enabled);
  return useQuery({
    queryKey: ['agents', id, 'profile'],
    queryFn: () =>
      getApiClient().get<PropertyAgentProfileDto>(`/agents/${id}/profile`),
    enabled: canFetch,
  });
}

export function useCreatePropertyAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyAgentInput) =>
      getApiClient().post<PropertyAgentDto>('/agents', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function useUpdatePropertyAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePropertyAgentInput;
    }) => getApiClient().patch<PropertyAgentDto>(`/agents/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function useArchivePropertyAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<{ success: boolean }>(`/agents/${id}/archive`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function usePropertyAgentAssignments(
  params?: {
    page?: number;
    limit?: number;
    agentId?: string;
    propertyId?: string;
    listingId?: string;
    status?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.agentId) searchParams.set('agentId', params.agentId);
  if (params?.propertyId) searchParams.set('propertyId', params.propertyId);
  if (params?.listingId) searchParams.set('listingId', params.listingId);
  if (params?.status) searchParams.set('status', params.status);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['agents', 'assignments', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyAgentAssignmentDto>>(
        `/agents/assignments/list${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreatePropertyAgentAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyAgentAssignmentInput) =>
      getApiClient().post<PropertyAgentAssignmentDto>(
        '/agents/assignments',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function useUpdatePropertyAgentAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePropertyAgentAssignmentInput;
    }) =>
      getApiClient().patch<PropertyAgentAssignmentDto>(
        `/agents/assignments/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function usePropertyAgentCommissions(
  params?: {
    page?: number;
    limit?: number;
    agentId?: string;
    status?: string;
    listingId?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.agentId) searchParams.set('agentId', params.agentId);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.listingId) searchParams.set('listingId', params.listingId);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['agents', 'commissions', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyAgentCommissionDto>>(
        `/agents/commissions/list${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useApprovePropertyAgentCommission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<PropertyAgentCommissionDto>(
        `/agents/commissions/${id}/approve`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function useVoidPropertyAgentCommission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<PropertyAgentCommissionDto>(
        `/agents/commissions/${id}/void`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function useAccrueAgentCommissionFromSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { listingId: string; saleAmount?: number }) =>
      getApiClient().post<{
        created: PropertyAgentCommissionDto[];
        count: number;
      }>('/agents/commissions/accrue-sale', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function usePropertyAgentPayouts(
  params?: { page?: number; limit?: number; agentId?: string; status?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.agentId) searchParams.set('agentId', params.agentId);
  if (params?.status) searchParams.set('status', params.status);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['agents', 'payouts', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyAgentPayoutDto>>(
        `/agents/payouts/list${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreatePropertyAgentPayout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyAgentPayoutInput) =>
      getApiClient().post<PropertyAgentPayoutDto>('/agents/payouts', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function useMarkPropertyAgentPayoutPaid() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<PropertyAgentPayoutDto>(
        `/agents/payouts/${id}/mark-paid`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function usePropertyAgentVisits(
  params?: {
    page?: number;
    limit?: number;
    agentId?: string;
    listingId?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.agentId) searchParams.set('agentId', params.agentId);
  if (params?.listingId) searchParams.set('listingId', params.listingId);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['agents', 'visits', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyAgentVisitDto>>(
        `/agents/visits/list${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreatePropertyAgentVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyAgentVisitInput) =>
      getApiClient().post<PropertyAgentVisitDto>('/agents/visits', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function usePropertyAgentTerritories(
  params?: { page?: number; limit?: number; agentId?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.agentId) searchParams.set('agentId', params.agentId);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['agents', 'territories', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<PropertyAgentTerritoryDto>>(
        `/agents/territories/list${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreatePropertyAgentTerritory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyAgentTerritoryInput) =>
      getApiClient().post<PropertyAgentTerritoryDto>(
        '/agents/territories',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function useHasCalendarAddon(enabled = true) {
  const { data: installed, isLoading } = useInstalledAddons(enabled);
  const hasCalendar =
    installed?.some(
      (addon) =>
        addon.addonSlug === ADDON_SLUGS.CALENDAR &&
        isReadableAddonEntitlement(addon),
    ) ?? false;

  return { hasCalendar, isLoading };
}

export function useCalendarEntries(
  params: { from: string; to: string } | null,
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(params));
  const searchParams = new URLSearchParams();
  if (params?.from) searchParams.set('from', params.from);
  if (params?.to) searchParams.set('to', params.to);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['calendar', 'entries', params],
    queryFn: () =>
      getApiClient().get<CalendarEntryDto[]>(
        `/calendar/entries${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCalendarPublicHolidays(year: number, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Number.isFinite(year));

  return useQuery({
    queryKey: ['calendar', 'public-holidays', year],
    queryFn: () =>
      getApiClient().get<HrPublicHolidayDto[]>(
        `/calendar/public-holidays?year=${year}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateCalendarEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCalendarEntryInput) =>
      getApiClient().post<CalendarEntryDto>('/calendar/entries', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', 'entries'] });
    },
  });
}

export function useUpdateCalendarEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateCalendarEntryInput;
    }) =>
      getApiClient().patch<CalendarEntryDto>(`/calendar/entries/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', 'entries'] });
    },
  });
}

export function useDeleteCalendarEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/calendar/entries/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', 'entries'] });
    },
  });
}

export function useChatRooms(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['chat', 'rooms'],
    queryFn: () => getApiClient().get<ChatRoomDto[]>('/chat/rooms'),
    enabled: canFetch,
    refetchInterval: 2500,
  });
}

export function useChatDirectory(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['chat', 'directory'],
    queryFn: () => getApiClient().get<ChatMemberDto[]>('/chat/directory'),
    enabled: canFetch,
  });
}

export function useChatUnreadSummary(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['chat', 'unread'],
    queryFn: () => getApiClient().get<ChatUnreadSummaryDto>('/chat/unread'),
    enabled: canFetch,
    refetchInterval: 5000,
  });
}

export function useChatMessages(roomId: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(roomId));
  return useQuery({
    queryKey: ['chat', 'messages', roomId],
    queryFn: () =>
      getApiClient().get<ChatMessageDto[]>(
        `/chat/rooms/${roomId}/messages?limit=80`,
      ),
    enabled: canFetch,
    refetchInterval: 2000,
  });
}

export function useCreateChatRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      type: 'dm' | 'group';
      name?: string;
      memberMembershipIds: string[];
    }) => getApiClient().post<ChatRoomDto>('/chat/rooms', input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['chat'] });
    },
  });
}

export function useSendChatMessage(roomId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { body?: string; mediaFileIds?: string[] }) =>
      getApiClient().post<ChatMessageDto>(
        `/chat/rooms/${roomId}/messages`,
        input,
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['chat', 'messages', roomId],
        }),
        queryClient.invalidateQueries({ queryKey: ['chat', 'rooms'] }),
        queryClient.invalidateQueries({ queryKey: ['chat', 'unread'] }),
      ]);
    },
  });
}

export function useMarkChatRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roomId: string) =>
      getApiClient().post<{ ok: boolean }>(`/chat/rooms/${roomId}/read`, {}),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['chat', 'rooms'] }),
        queryClient.invalidateQueries({ queryKey: ['chat', 'unread'] }),
      ]);
    },
  });
}

export function useAddChatRoomMembers(roomId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { memberMembershipIds: string[] }) =>
      getApiClient().post<ChatRoomDto | null>(
        `/chat/rooms/${roomId}/members`,
        input,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['chat'] });
    },
  });
}

export function useMemoFolderCounts(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['memo', 'counts'],
    queryFn: () =>
      getApiClient().get<OfficeMemoFolderCountsDto>('/memo/counts'),
    enabled: canFetch,
    refetchInterval: 15_000,
  });
}

export function useMemoDirectory(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['memo', 'directory'],
    queryFn: () =>
      getApiClient().get<OfficeMemoDirectoryDto>('/memo/directory'),
    enabled: canFetch,
  });
}

export function useOfficeMemos(
  folder: OfficeMemoFolder,
  q?: string,
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['memo', 'list', folder, q ?? ''],
    queryFn: () => {
      const params = new URLSearchParams({ folder });
      if (q?.trim()) params.set('q', q.trim());
      return getApiClient().get<OfficeMemoListItemDto[]>(
        `/memo?${params.toString()}`,
      );
    },
    enabled: canFetch,
  });
}

export function useOfficeMemo(memoId: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(memoId));
  return useQuery({
    queryKey: ['memo', 'detail', memoId],
    queryFn: () => getApiClient().get<OfficeMemoDetailDto>(`/memo/${memoId}`),
    enabled: canFetch,
  });
}

export function useCreateOfficeMemo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOfficeMemoInput) =>
      getApiClient().post<OfficeMemoDetailDto>('/memo', input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['memo'] });
    },
  });
}

export function useUpdateOfficeMemo(memoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateOfficeMemoInput) =>
      getApiClient().patch<OfficeMemoDetailDto>(`/memo/${memoId}`, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['memo'] });
    },
  });
}

export function usePublishOfficeMemo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memoId: string) =>
      getApiClient().post<OfficeMemoDetailDto>(`/memo/${memoId}/publish`, {}),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['memo'] });
    },
  });
}

export function useAcknowledgeOfficeMemo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memoId: string) =>
      getApiClient().post<OfficeMemoDetailDto>(
        `/memo/${memoId}/acknowledge`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['memo'] });
    },
  });
}

export function useArchiveOfficeMemo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memoId: string) =>
      getApiClient().post<OfficeMemoDetailDto>(`/memo/${memoId}/archive`, {}),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['memo'] });
    },
  });
}

export function useUpdateChatRoom(roomId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string }) =>
      getApiClient().patch<ChatRoomDto>(`/chat/rooms/${roomId}`, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['chat'] });
    },
  });
}

export function useInAppNotifications(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: () =>
      getApiClient().get<InAppNotificationListDto>('/notifications?limit=40'),
    enabled: canFetch,
    refetchInterval: 15_000,
  });
}

export function useInAppUnreadCount(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () =>
      getApiClient().get<{ unreadCount: number }>(
        '/notifications/unread-count',
      ),
    enabled: canFetch,
    refetchInterval: 15_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<InAppNotificationDto>(
        `/notifications/${id}/read`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      getApiClient().post<{ updated: number }>('/notifications/read-all', {}),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useLogisticsOverview(
  params?: {
    dateFrom?: string;
    dateTo?: string;
    riderId?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  if (params?.riderId) searchParams.set('riderId', params.riderId);
  const query = searchParams.toString();
  return useQuery({
    queryKey: ['logistics', 'overview', params],
    queryFn: () =>
      getApiClient().get<LogisticsOverviewDto>(
        `/logistics/overview${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLogisticsContacts(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.search) query.set('search', params.search);
  if (params?.role) query.set('role', params.role);
  const qs = query.toString();
  return useQuery({
    queryKey: ['logistics', 'contacts', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LogisticsContactDto>>(
        `/logistics/contacts${qs ? `?${qs}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLogisticsContactProfile(
  id: string | null,
  params?: {
    page?: number;
    limit?: number;
    partyRole?: 'sender' | 'recipient' | 'all';
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.partyRole && params.partyRole !== 'all') {
    query.set('partyRole', params.partyRole);
  }
  const qs = query.toString();
  return useQuery({
    queryKey: ['logistics', 'contacts', id, 'profile', params],
    queryFn: () =>
      getApiClient().get<LogisticsContactProfileDto>(
        `/logistics/contacts/${id}${qs ? `?${qs}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateLogisticsContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLogisticsContactInput) =>
      getApiClient().post<LogisticsContactDto>('/logistics/contacts', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'contacts'] });
    },
  });
}

export function useUpdateLogisticsContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateLogisticsContactInput;
    }) =>
      getApiClient().patch<LogisticsContactDto>(
        `/logistics/contacts/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'contacts'] });
    },
  });
}

export function useDeleteLogisticsContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/logistics/contacts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'contacts'] });
    },
  });
}

export function useNotifyLogisticsShipment() {
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: NotifyLogisticsShipmentInput;
    }) =>
      getApiClient().post<{
        trackingNumber: string;
        results: Array<{
          audience: string;
          emailSent: boolean;
          smsSent: boolean;
          skippedReason?: string;
        }>;
      }>(`/logistics/shipments/${id}/notify`, input),
  });
}

export function useNotifyLogisticsContact() {
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: NotifyLogisticsContactInput;
    }) =>
      getApiClient().post<{
        contactId: string;
        emailSent: boolean;
        smsSent: boolean;
        skippedReason?: string;
      }>(`/logistics/contacts/${id}/notify`, input),
  });
}

export function useLogisticsSettings(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['logistics', 'settings'],
    queryFn: () =>
      getApiClient().get<LogisticsSettingsDto>('/logistics/settings'),
    enabled: canFetch,
  });
}

export function useUpdateLogisticsSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateLogisticsSettingsInput) =>
      getApiClient().patch<LogisticsSettingsDto>('/logistics/settings', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'settings'] });
    },
  });
}

export function useLogisticsShipments(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    priority?: string;
    paymentStatus?: string;
    codStatus?: string;
    riderId?: string;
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
  if (params?.priority) searchParams.set('priority', params.priority);
  if (params?.paymentStatus)
    searchParams.set('paymentStatus', params.paymentStatus);
  if (params?.codStatus) searchParams.set('codStatus', params.codStatus);
  if (params?.riderId) searchParams.set('riderId', params.riderId);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['logistics', 'shipments', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LogisticsShipmentDto>>(
        `/logistics/shipments${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLogisticsShipment(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['logistics', 'shipments', id],
    queryFn: () =>
      getApiClient().get<LogisticsShipmentDto>(`/logistics/shipments/${id}`),
    enabled: canFetch,
  });
}

export function useCreateLogisticsShipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLogisticsShipmentInput) =>
      getApiClient().post<LogisticsShipmentDto>('/logistics/shipments', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics'] });
    },
  });
}

export function useUpdateLogisticsShipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateLogisticsShipmentInput;
    }) =>
      getApiClient().patch<LogisticsShipmentDto>(
        `/logistics/shipments/${id}`,
        input,
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['logistics'] });
      queryClient.invalidateQueries({
        queryKey: ['logistics', 'shipments', variables.id],
      });
    },
  });
}

export function useTransitionLogisticsShipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: TransitionLogisticsShipmentInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/transitions`,
        input,
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['logistics'] });
      queryClient.invalidateQueries({
        queryKey: ['logistics', 'shipments', variables.id],
      });
    },
  });
}

function invalidateLogisticsShipment(
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
) {
  queryClient.invalidateQueries({ queryKey: ['logistics'] });
  queryClient.invalidateQueries({ queryKey: ['logistics', 'shipments', id] });
}

export function useLogisticsRiders(
  params?: { page?: number; limit?: number; search?: string; status?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  const query = searchParams.toString();
  return useQuery({
    queryKey: ['logistics', 'riders', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LogisticsRiderDto>>(
        `/logistics/riders${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLogisticsRider(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['logistics', 'riders', id],
    queryFn: () =>
      getApiClient().get<LogisticsRiderDto>(`/logistics/riders/${id}`),
    enabled: canFetch,
  });
}

export function useLogisticsRiderOptions(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['logistics', 'riders', 'options'],
    queryFn: () =>
      getApiClient().get<LogisticsRiderSummaryDto[]>(
        '/logistics/riders/options',
      ),
    enabled: canFetch,
  });
}

export function useCreateLogisticsRider() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLogisticsRiderInput) =>
      getApiClient().post<LogisticsRiderDto>('/logistics/riders', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'riders'] });
    },
  });
}

export function useUpdateLogisticsRider() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateLogisticsRiderInput;
    }) =>
      getApiClient().patch<LogisticsRiderDto>(`/logistics/riders/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'riders'] });
      queryClient.invalidateQueries({
        queryKey: ['logistics', 'riders', variables.id],
      });
    },
  });
}

export function useDeleteLogisticsRider() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ message: string }>(`/logistics/riders/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'riders'] });
    },
  });
}

export function useAssignLogisticsRider() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: AssignLogisticsRiderInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/assign-rider`,
        input,
      ),
    onSuccess: (_data, variables) =>
      invalidateLogisticsShipment(queryClient, variables.id),
  });
}

export function useLogisticsPickup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input?: LogisticsShipmentActionInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/pickup`,
        input ?? {},
      ),
    onSuccess: (_data, variables) =>
      invalidateLogisticsShipment(queryClient, variables.id),
  });
}

export function useLogisticsOutForDelivery() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input?: LogisticsShipmentActionInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/out-for-delivery`,
        input ?? {},
      ),
    onSuccess: (_data, variables) =>
      invalidateLogisticsShipment(queryClient, variables.id),
  });
}

export function useLogisticsDeliver() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input?: LogisticsShipmentActionInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/deliver`,
        input ?? {},
      ),
    onSuccess: (_data, variables) =>
      invalidateLogisticsShipment(queryClient, variables.id),
  });
}

export function useLogisticsFailDelivery() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: FailLogisticsDeliveryInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/fail-delivery`,
        input,
      ),
    onSuccess: (_data, variables) =>
      invalidateLogisticsShipment(queryClient, variables.id),
  });
}

export function useLogisticsReturn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: ReturnLogisticsShipmentInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/return`,
        input,
      ),
    onSuccess: (_data, variables) =>
      invalidateLogisticsShipment(queryClient, variables.id),
  });
}

export function useLogisticsHubs(
  params?: { page?: number; limit?: number; search?: string; status?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.search) query.set('search', params.search);
  if (params?.status) query.set('status', params.status);
  const qs = query.toString();
  return useQuery({
    queryKey: ['logistics', 'hubs', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LogisticsHubDto>>(
        `/logistics/hubs${qs ? `?${qs}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLogisticsHubOptions(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['logistics', 'hubs', 'options'],
    queryFn: () =>
      getApiClient().get<LogisticsHubSummaryDto[]>('/logistics/hubs/options'),
    enabled: canFetch,
  });
}

export function useCreateLogisticsHub() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLogisticsHubInput) =>
      getApiClient().post<LogisticsHubDto>('/logistics/hubs', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'hubs'] });
    },
  });
}

export function useUpdateLogisticsHub() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateLogisticsHubInput;
    }) => getApiClient().patch<LogisticsHubDto>(`/logistics/hubs/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'hubs'] });
    },
  });
}

export function useLogisticsZones(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    hubId?: string;
    isActive?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.search) query.set('search', params.search);
  if (params?.hubId) query.set('hubId', params.hubId);
  if (params?.isActive !== undefined)
    query.set('isActive', String(params.isActive));
  const qs = query.toString();
  return useQuery({
    queryKey: ['logistics', 'zones', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LogisticsZoneDto>>(
        `/logistics/zones${qs ? `?${qs}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLogisticsZoneOptions(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['logistics', 'zones', 'options'],
    queryFn: () =>
      getApiClient().get<LogisticsZoneSummaryDto[]>('/logistics/zones/options'),
    enabled: canFetch,
  });
}

export function useCreateLogisticsZone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLogisticsZoneInput) =>
      getApiClient().post<LogisticsZoneDto>('/logistics/zones', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'zones'] });
    },
  });
}

export function useUpdateLogisticsZone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateLogisticsZoneInput;
    }) =>
      getApiClient().patch<LogisticsZoneDto>(`/logistics/zones/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'zones'] });
    },
  });
}

export function useLogisticsDispatchBoard(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['logistics', 'dispatch', 'board'],
    queryFn: () =>
      getApiClient().get<LogisticsDispatchBoardDto>(
        '/logistics/dispatch/board',
      ),
    enabled: canFetch,
  });
}

export function useLogisticsDispatchQueue(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    hubId?: string;
    zoneId?: string;
    riderId?: string;
    unassignedOnly?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.search) query.set('search', params.search);
  if (params?.status) query.set('status', params.status);
  if (params?.hubId) query.set('hubId', params.hubId);
  if (params?.zoneId) query.set('zoneId', params.zoneId);
  if (params?.riderId) query.set('riderId', params.riderId);
  if (params?.unassignedOnly) query.set('unassignedOnly', 'true');
  const qs = query.toString();
  return useQuery({
    queryKey: ['logistics', 'dispatch', 'queue', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LogisticsShipmentDto>>(
        `/logistics/dispatch/queue${qs ? `?${qs}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLogisticsDeliveryRuns(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    riderId?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.search) query.set('search', params.search);
  if (params?.status) query.set('status', params.status);
  if (params?.riderId) query.set('riderId', params.riderId);
  const qs = query.toString();
  return useQuery({
    queryKey: ['logistics', 'runs', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LogisticsDeliveryRunDto>>(
        `/logistics/runs${qs ? `?${qs}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLogisticsDeliveryRun(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['logistics', 'runs', id],
    queryFn: () =>
      getApiClient().get<LogisticsDeliveryRunDto>(`/logistics/runs/${id}`),
    enabled: canFetch && Boolean(id),
  });
}

export function useCreateLogisticsDeliveryRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLogisticsDeliveryRunInput) =>
      getApiClient().post<LogisticsDeliveryRunDto>('/logistics/runs', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'runs'] });
      queryClient.invalidateQueries({ queryKey: ['logistics', 'dispatch'] });
      queryClient.invalidateQueries({ queryKey: ['logistics', 'shipments'] });
    },
  });
}

export function useUpdateLogisticsDeliveryRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateLogisticsDeliveryRunInput;
    }) =>
      getApiClient().patch<LogisticsDeliveryRunDto>(
        `/logistics/runs/${id}`,
        input,
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'runs'] });
      queryClient.invalidateQueries({
        queryKey: ['logistics', 'runs', variables.id],
      });
    },
  });
}

export function useStartLogisticsDeliveryRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<LogisticsDeliveryRunDto>(
        `/logistics/runs/${id}/start`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'runs'] });
      queryClient.invalidateQueries({ queryKey: ['logistics', 'dispatch'] });
    },
  });
}

export function useCompleteLogisticsDeliveryRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<LogisticsDeliveryRunDto>(
        `/logistics/runs/${id}/complete`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'runs'] });
      queryClient.invalidateQueries({ queryKey: ['logistics', 'dispatch'] });
      queryClient.invalidateQueries({ queryKey: ['logistics', 'riders'] });
    },
  });
}

export function useMoveShipmentToHub() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: MoveShipmentToHubInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/move-to-hub`,
        input,
      ),
    onSuccess: (_data, variables) =>
      invalidateLogisticsShipment(queryClient, variables.id),
  });
}

export function useSetShipmentZone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: SetShipmentZoneInput }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/set-zone`,
        input,
      ),
    onSuccess: (_data, variables) =>
      invalidateLogisticsShipment(queryClient, variables.id),
  });
}

export function useLogisticsPricingRules(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.search) query.set('search', params.search);
  if (params?.isActive !== undefined)
    query.set('isActive', String(params.isActive));
  const qs = query.toString();
  return useQuery({
    queryKey: ['logistics', 'pricing', 'rules', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LogisticsPricingRuleDto>>(
        `/logistics/pricing/rules${qs ? `?${qs}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateLogisticsPricingRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLogisticsPricingRuleInput) =>
      getApiClient().post<LogisticsPricingRuleDto>(
        '/logistics/pricing/rules',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'pricing'] });
    },
  });
}

export function useUpdateLogisticsPricingRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateLogisticsPricingRuleInput;
    }) =>
      getApiClient().patch<LogisticsPricingRuleDto>(
        `/logistics/pricing/rules/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'pricing'] });
    },
  });
}

export function useQuoteLogisticsPricing() {
  return useMutation({
    mutationFn: (input: QuoteLogisticsPricingInput) =>
      getApiClient().post<LogisticsPricingQuoteDto>(
        '/logistics/pricing/quote',
        input,
      ),
  });
}

export function useLogisticsCodOverview(
  params?: {
    dateFrom?: string;
    dateTo?: string;
    riderId?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  if (params?.riderId) searchParams.set('riderId', params.riderId);
  const query = searchParams.toString();
  return useQuery({
    queryKey: ['logistics', 'cod', 'overview', params],
    queryFn: () =>
      getApiClient().get<LogisticsCodOverviewDto>(
        `/logistics/cod/overview${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useLogisticsCodShipments(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    codStatus?: string;
    riderId?: string;
    dateFrom?: string;
    dateTo?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.search) query.set('search', params.search);
  if (params?.codStatus) query.set('codStatus', params.codStatus);
  if (params?.riderId) query.set('riderId', params.riderId);
  if (params?.dateFrom) query.set('dateFrom', params.dateFrom);
  if (params?.dateTo) query.set('dateTo', params.dateTo);
  const qs = query.toString();
  return useQuery({
    queryKey: ['logistics', 'cod', 'shipments', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LogisticsCodShipmentDto>>(
        `/logistics/cod/shipments${qs ? `?${qs}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCollectLogisticsCod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: CollectLogisticsCodInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/cod/collect`,
        input,
      ),
    onSuccess: (_data, variables) => {
      invalidateLogisticsShipment(queryClient, variables.id);
      queryClient.invalidateQueries({ queryKey: ['logistics', 'cod'] });
    },
  });
}

export function useRemitLogisticsCod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: RemitLogisticsCodInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/cod/remit`,
        input,
      ),
    onSuccess: (_data, variables) => {
      invalidateLogisticsShipment(queryClient, variables.id);
      queryClient.invalidateQueries({ queryKey: ['logistics', 'cod'] });
    },
  });
}

export function useSettleLogisticsCod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input?: SettleLogisticsCodInput;
    }) =>
      getApiClient().post<LogisticsShipmentDto>(
        `/logistics/shipments/${id}/cod/settle`,
        input ?? {},
      ),
    onSuccess: (_data, variables) => {
      invalidateLogisticsShipment(queryClient, variables.id);
      queryClient.invalidateQueries({ queryKey: ['logistics', 'cod'] });
    },
  });
}

export function useLogisticsCommissions(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    riderId?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.search) query.set('search', params.search);
  if (params?.riderId) query.set('riderId', params.riderId);
  if (params?.status) query.set('status', params.status);
  if (params?.dateFrom) query.set('dateFrom', params.dateFrom);
  if (params?.dateTo) query.set('dateTo', params.dateTo);
  const qs = query.toString();
  return useQuery({
    queryKey: ['logistics', 'commissions', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<LogisticsRiderCommissionDto>>(
        `/logistics/commissions${qs ? `?${qs}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useUpdateLogisticsCommission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateLogisticsCommissionInput;
    }) =>
      getApiClient().patch<LogisticsRiderCommissionDto>(
        `/logistics/commissions/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics', 'commissions'] });
    },
  });
}

export function useLogisticsMapConfig(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['logistics', 'map', 'config'],
    queryFn: () =>
      getApiClient().get<LogisticsMapConfigDto>('/logistics/map/config'),
    enabled: canFetch,
  });
}

export function useLogisticsMapMarkers(
  params?: { shipmentId?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const query = new URLSearchParams();
  if (params?.shipmentId) query.set('shipmentId', params.shipmentId);
  const qs = query.toString();
  return useQuery({
    queryKey: ['logistics', 'map', 'markers', params],
    queryFn: () =>
      getApiClient().get<LogisticsMapViewDto>(
        `/logistics/map/markers${qs ? `?${qs}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useGeocodeLogistics() {
  return useMutation({
    mutationFn: (input: GeocodeLogisticsInput) =>
      getApiClient().post<LogisticsGeocodeResultDto[]>(
        '/logistics/map/geocode',
        input,
      ),
  });
}

export function usePublicLogisticsTracking(
  trackingNumber: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: ['public', 'logistics', 'track', trackingNumber],
    queryFn: () =>
      getApiClient().get<LogisticsPublicTrackingDto>(
        `/public/logistics/track/${encodeURIComponent(trackingNumber!)}`,
      ),
    enabled: enabled && Boolean(trackingNumber && trackingNumber.length >= 4),
    retry: false,
  });
}

export function useProjectsOverview(
  params?: { dateFrom?: string; dateTo?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['projects', 'overview', params],
    queryFn: () =>
      getApiClient().get<ProjectsOverviewDto>(
        `/projects/overview${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useProjects(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    priority?: string;
    dueDateFrom?: string;
    dueDateTo?: string;
    dateFrom?: string;
    dateTo?: string;
    mine?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.priority) searchParams.set('priority', params.priority);
  if (params?.dueDateFrom) searchParams.set('dueDateFrom', params.dueDateFrom);
  if (params?.dueDateTo) searchParams.set('dueDateTo', params.dueDateTo);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  if (params?.mine) searchParams.set('mine', 'true');
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['projects', 'list', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<ProjectSummaryDto>>(
        `/projects${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useProject(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['projects', id],
    queryFn: () => getApiClient().get<ProjectDetailDto>(`/projects/${id}`),
    enabled: canFetch,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) =>
      getApiClient().post<ProjectSummaryDto>('/projects', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateProjectInput }) =>
      getApiClient().patch<ProjectSummaryDto>(`/projects/${id}`, input),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects', id] });
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(`/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useProjectTasks(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    projectId?: string;
    status?: string;
    priority?: string;
    dateFrom?: string;
    dateTo?: string;
    mine?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.projectId) searchParams.set('projectId', params.projectId);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.priority) searchParams.set('priority', params.priority);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  if (params?.mine) searchParams.set('mine', 'true');
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['projects', 'tasks', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<ProjectTaskDto>>(
        `/projects/tasks${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useProjectTaskBoard(
  params?: {
    projectId?: string;
    dateFrom?: string;
    dateTo?: string;
    limit?: number;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.projectId) searchParams.set('projectId', params.projectId);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  if (params?.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['projects', 'board', params],
    queryFn: () =>
      getApiClient().get<ProjectBoardColumnDto[]>(
        `/projects/tasks/board${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useProjectTask(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['projects', 'tasks', id],
    queryFn: () =>
      getApiClient().get<ProjectTaskDetailDto>(`/projects/tasks/${id}`),
    enabled: canFetch,
  });
}

export function useCreateProjectTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectTaskInput) =>
      getApiClient().post<ProjectTaskDto>('/projects/tasks', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useUpdateProjectTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateProjectTaskInput;
    }) => getApiClient().patch<ProjectTaskDto>(`/projects/tasks/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useUpdateProjectTaskStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: UpdateProjectTaskStatusInput['status'];
    }) =>
      getApiClient().patch<ProjectTaskDto>(`/projects/tasks/${id}/status`, {
        status,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useCompleteProjectTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<ProjectTaskDto>(`/projects/tasks/${id}/complete`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useAddProjectTaskComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      taskId,
      input,
    }: {
      taskId: string;
      input: CreateProjectTaskCommentInput;
    }) => getApiClient().post(`/projects/tasks/${taskId}/comments`, input),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({
        queryKey: ['projects', 'tasks', taskId],
      });
    },
  });
}

export function useProjectMilestones(
  params?: {
    page?: number;
    limit?: number;
    projectId?: string;
    status?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.projectId) searchParams.set('projectId', params.projectId);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.search) searchParams.set('search', params.search);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['projects', 'milestones', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<ProjectMilestoneDto>>(
        `/projects/milestones${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useProjectMilestone(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['projects', 'milestones', id],
    queryFn: () =>
      getApiClient().get<ProjectMilestoneDetailDto>(
        `/projects/milestones/${id}`,
      ),
    enabled: canFetch,
  });
}

export function useProjectMilestonesOverview(
  params?: { projectId?: string; dateFrom?: string; dateTo?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.projectId) searchParams.set('projectId', params.projectId);
  if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
  if (params?.dateTo) searchParams.set('dateTo', params.dateTo);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['projects', 'milestones', 'overview', params],
    queryFn: () =>
      getApiClient().get<ProjectMilestonesOverviewDto>(
        `/projects/milestones/overview${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateProjectMilestone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectMilestoneInput) =>
      getApiClient().post<ProjectMilestoneDto>('/projects/milestones', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useUpdateProjectMilestone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateProjectMilestoneInput;
    }) =>
      getApiClient().patch<ProjectMilestoneDto>(
        `/projects/milestones/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useProjectOptions(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['projects', 'options'],
    queryFn: () =>
      getApiClient().get<
        { id: string; name: string; code: string | null; status: string }[]
      >('/projects/options/projects'),
    enabled: canFetch,
  });
}

export function useProjectEmployeeOptions(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['projects', 'employee-options'],
    queryFn: () =>
      getApiClient().get<
        {
          id: string;
          label: string;
          employeeNumber: string | null;
          jobTitle: string | null;
        }[]
      >('/projects/options/employees'),
    enabled: canFetch,
  });
}

export function useProjectSchedule(projectId: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(projectId));
  return useQuery({
    queryKey: ['projects', projectId, 'schedule'],
    queryFn: () =>
      getApiClient().get<ProjectScheduleDto>(`/projects/${projectId}/schedule`),
    enabled: canFetch,
    staleTime: 30_000,
  });
}

export function useAddProjectMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectMemberInput) =>
      getApiClient().post<ProjectMemberDto>('/projects/members', input),
    onSuccess: (_, input) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({
        queryKey: ['projects', input.projectId],
      });
    },
  });
}

export function useUpdateProjectMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateProjectMemberInput;
    }) =>
      getApiClient().patch<ProjectMemberDto>(`/projects/members/${id}`, input),
    onSuccess: (member) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({
        queryKey: ['projects', member.projectId],
      });
    },
  });
}

export function useProjectFinanceSummary(
  projectId: string | null,
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(Boolean(projectId) && enabled);
  return useQuery({
    queryKey: ['projects', 'finance', 'summary', projectId],
    queryFn: () =>
      getApiClient().get<ProjectFinanceSummaryDto>(
        `/projects/${projectId}/finance/summary`,
      ),
    enabled: canFetch,
  });
}

export function useProjectExpenses(
  projectId: string | null,
  params?: { page?: number; limit?: number; status?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(Boolean(projectId) && enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.status) searchParams.set('status', params.status);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['projects', 'finance', 'expenses', projectId, params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<ProjectExpenseDto>>(
        `/projects/${projectId}/expenses${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useProjectIncomes(
  projectId: string | null,
  params?: { page?: number; limit?: number; status?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(Boolean(projectId) && enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.status) searchParams.set('status', params.status);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['projects', 'finance', 'incomes', projectId, params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<ProjectIncomeDto>>(
        `/projects/${projectId}/incomes${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateProjectExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      ...body
    }: {
      projectId: string;
      description: string;
      vendorName?: string;
      amount: number;
      expenseDate: string;
      paymentMethod?: 'accrual' | 'cash';
      expenseAccountId?: string;
      notes?: string;
    }) =>
      getApiClient().post<ProjectExpenseDto>(
        `/projects/${projectId}/expenses`,
        body,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['projects', 'finance'],
      });
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useCreateProjectIncome() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      ...body
    }: {
      projectId: string;
      description: string;
      payerName?: string;
      amount: number;
      incomeDate: string;
      revenueAccountId?: string;
      notes?: string;
    }) =>
      getApiClient().post<ProjectIncomeDto>(
        `/projects/${projectId}/incomes`,
        body,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['projects', 'finance'],
      });
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useUpdateProjectExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Record<string, unknown>;
    }) =>
      getApiClient().patch<ProjectExpenseDto>(
        `/projects/expenses/${id}`,
        input,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['projects', 'finance'],
      });
    },
  });
}

export function useUpdateProjectIncome() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Record<string, unknown>;
    }) =>
      getApiClient().patch<ProjectIncomeDto>(`/projects/incomes/${id}`, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['projects', 'finance'],
      });
    },
  });
}

export function useApproveProjectExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<ProjectExpenseDto>(
        `/projects/expenses/${id}/approve`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['projects', 'finance'],
      });
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'postings'],
      });
    },
  });
}

export function useReceiveProjectIncome() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<ProjectIncomeDto>(
        `/projects/incomes/${id}/receive`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['projects', 'finance'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['accounting', 'postings'],
      });
    },
  });
}

export function useVoidProjectExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<ProjectExpenseDto>(
        `/projects/expenses/${id}/void`,
        {},
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['projects', 'finance'],
      });
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useVoidProjectIncome() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<ProjectIncomeDto>(`/projects/incomes/${id}/void`, {}),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['projects', 'finance'],
      });
    },
  });
}

export function useWorkflowOverview(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['workflow', 'overview'],
    queryFn: () =>
      getApiClient().get<WorkflowOverviewDto>('/workflow/overview'),
    enabled: canFetch,
  });
}

export function useWorkflowTypes(includeInactive = false, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['workflow', 'types', { includeInactive }],
    queryFn: () =>
      getApiClient().get<WorkflowTypeDto[]>(
        `/workflow/types${includeInactive ? '?includeInactive=true' : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useWorkflowType(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['workflow', 'types', id],
    queryFn: () => getApiClient().get<WorkflowTypeDto>(`/workflow/types/${id}`),
    enabled: canFetch,
  });
}

export function useCreateWorkflowType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWorkflowTypeInput) =>
      getApiClient().post<WorkflowTypeDto>('/workflow/types', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
    },
  });
}

export function useUpdateWorkflowType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateWorkflowTypeInput;
    }) => getApiClient().patch<WorkflowTypeDto>(`/workflow/types/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
    },
  });
}

export function useWorkflowRequests(
  params?: {
    page?: number;
    limit?: number;
    status?: string;
    workflowTypeId?: string;
    mine?: boolean;
    pendingApprovals?: boolean;
    actionedByMe?: boolean;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.status) searchParams.set('status', params.status);
  if (params?.workflowTypeId) {
    searchParams.set('workflowTypeId', params.workflowTypeId);
  }
  if (params?.mine) searchParams.set('mine', 'true');
  if (params?.pendingApprovals) searchParams.set('pendingApprovals', 'true');
  if (params?.actionedByMe) searchParams.set('actionedByMe', 'true');
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['workflow', 'requests', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<WorkflowRequestSummaryDto>>(
        `/workflow/requests${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useWorkflowPendingApprovals(
  params?: { page?: number; limit?: number },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['workflow', 'pending-approvals', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<WorkflowRequestSummaryDto>>(
        `/workflow/pending-approvals${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useWorkflowRequest(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['workflow', 'requests', id],
    queryFn: () =>
      getApiClient().get<WorkflowRequestDetailDto>(`/workflow/requests/${id}`),
    enabled: canFetch,
  });
}

export function useCreateWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWorkflowRequestInput) =>
      getApiClient().post<WorkflowRequestDetailDto>(
        '/workflow/requests',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
    },
  });
}

export function useUpdateWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateWorkflowRequestInput;
    }) =>
      getApiClient().patch<WorkflowRequestDetailDto>(
        `/workflow/requests/${id}`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({ queryKey: ['workflow', 'requests', id] });
    },
  });
}

export function useUploadWorkflowAttachments() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      files,
    }: {
      requestId: string;
      files: File[];
    }) => {
      const formData = new FormData();
      for (const file of files) {
        formData.append('files', file);
      }
      return getApiClient().postForm<WorkflowAttachmentDto[]>(
        `/workflow/requests/${requestId}/attachments`,
        formData,
      );
    },
    onSuccess: (_, { requestId }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({
        queryKey: ['workflow', 'requests', requestId],
      });
    },
  });
}

export function useDeleteWorkflowAttachment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      attachmentId,
    }: {
      requestId: string;
      attachmentId: string;
    }) =>
      getApiClient().delete<{ message: string }>(
        `/workflow/requests/${requestId}/attachments/${attachmentId}`,
      ),
    onSuccess: (_, { requestId }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({
        queryKey: ['workflow', 'requests', requestId],
      });
    },
  });
}

export function useSubmitWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: SubmitWorkflowRequestInput;
    }) =>
      getApiClient().post<WorkflowRequestDetailDto>(
        `/workflow/requests/${id}/submit`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({ queryKey: ['workflow', 'requests', id] });
    },
  });
}

export function useCancelWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: CancelWorkflowRequestInput;
    }) =>
      getApiClient().post<WorkflowRequestDetailDto>(
        `/workflow/requests/${id}/cancel`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({ queryKey: ['workflow', 'requests', id] });
    },
  });
}

export function useApproveWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: ApproveWorkflowRequestInput;
    }) =>
      getApiClient().post<WorkflowRequestDetailDto>(
        `/workflow/requests/${id}/approve`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({ queryKey: ['workflow', 'requests', id] });
    },
  });
}

export function useFinalApproveWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: FinalApproveWorkflowRequestInput;
    }) =>
      getApiClient().post<WorkflowRequestDetailDto>(
        `/workflow/requests/${id}/final-approve`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({ queryKey: ['workflow', 'requests', id] });
    },
  });
}

export function useRejectWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: RejectWorkflowRequestInput;
    }) =>
      getApiClient().post<WorkflowRequestDetailDto>(
        `/workflow/requests/${id}/reject`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({ queryKey: ['workflow', 'requests', id] });
    },
  });
}

export function useReturnWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: ReturnWorkflowRequestInput;
    }) =>
      getApiClient().post<WorkflowRequestDetailDto>(
        `/workflow/requests/${id}/return`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({ queryKey: ['workflow', 'requests', id] });
    },
  });
}

export function useClarificationWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: ClarificationWorkflowRequestInput;
    }) =>
      getApiClient().post<WorkflowRequestDetailDto>(
        `/workflow/requests/${id}/clarification`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({ queryKey: ['workflow', 'requests', id] });
    },
  });
}

export function useDelegateWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: DelegateWorkflowRequestInput;
    }) =>
      getApiClient().post<WorkflowRequestDetailDto>(
        `/workflow/requests/${id}/delegate`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({ queryKey: ['workflow', 'requests', id] });
    },
  });
}

export function useReassignWorkflowRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: ReassignWorkflowRequestInput;
    }) =>
      getApiClient().post<WorkflowRequestDetailDto>(
        `/workflow/requests/${id}/reassign`,
        input,
      ),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['workflow'] });
      queryClient.invalidateQueries({ queryKey: ['workflow', 'requests', id] });
    },
  });
}

export function useWorkflowEligibleApprovers(
  params: {
    workflowTypeId: string;
    requestId?: string;
    search?: string;
    amount?: number;
    currency?: string;
    limit?: number;
  } | null,
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(
    enabled && Boolean(params?.workflowTypeId),
  );
  const searchParams = new URLSearchParams();
  if (params?.workflowTypeId) {
    searchParams.set('workflowTypeId', params.workflowTypeId);
  }
  if (params?.requestId) searchParams.set('requestId', params.requestId);
  if (params?.search) searchParams.set('search', params.search);
  if (params?.amount != null) searchParams.set('amount', String(params.amount));
  if (params?.currency) searchParams.set('currency', params.currency);
  if (params?.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['workflow', 'eligible-approvers', params],
    queryFn: () =>
      getApiClient().get<WorkflowEligibleApproverDto[]>(
        `/workflow/eligible-approvers?${query}`,
      ),
    enabled: canFetch,
  });
}

export function useWorkflowRequestChain(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['workflow', 'requests', id, 'chain'],
    queryFn: () =>
      getApiClient().get<WorkflowStepDto[]>(`/workflow/requests/${id}/chain`),
    enabled: canFetch,
  });
}

export function useWorkflowRequestAudit(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['workflow', 'requests', id, 'audit'],
    queryFn: () =>
      getApiClient().get<WorkflowActionDto[]>(`/workflow/requests/${id}/audit`),
    enabled: canFetch,
  });
}

export function useAiBriefing(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['ai', 'briefing'],
    queryFn: () => getApiClient().get<AiDailyBriefingDto>('/ai/briefing'),
    enabled: canFetch,
  });
}

export function useAiConversations(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['ai', 'conversations'],
    queryFn: () =>
      getApiClient().get<AiConversationSummaryDto[]>('/ai/conversations'),
    enabled: canFetch,
  });
}

export function useAiConversation(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(id));
  return useQuery({
    queryKey: ['ai', 'conversations', id],
    queryFn: () =>
      getApiClient().get<AiConversationDetailDto>(`/ai/conversations/${id}`),
    enabled: canFetch,
  });
}

export function useAiUsage(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['ai', 'usage'],
    queryFn: () => getApiClient().get<AiUsageSummaryDto>('/ai/usage'),
    enabled: canFetch,
  });
}

export function useAiSettings(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['ai', 'settings'],
    queryFn: () => getApiClient().get<AiSettingsDto>('/ai/settings'),
    enabled: canFetch,
  });
}

export function useAiAuditLog(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['ai', 'audit'],
    queryFn: () => getApiClient().get<AiAuditLogDto[]>('/ai/audit'),
    enabled: canFetch,
  });
}

export function useAiChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AiChatInput) =>
      getApiClient().post<AiChatResponseDto>('/ai/chat', input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'conversations'] });
      queryClient.invalidateQueries({
        queryKey: ['ai', 'conversations', data.conversationId],
      });
      queryClient.invalidateQueries({ queryKey: ['ai', 'usage'] });
    },
  });
}

export function useConfirmAiAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      confirmationId,
      input,
    }: {
      confirmationId: string;
      input: ConfirmAiActionInput;
    }) =>
      getApiClient().post<{
        executed: boolean;
        output?: Record<string, unknown>;
      }>(`/ai/actions/${confirmationId}/confirm`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai'] });
    },
  });
}

export function useUpdateAiSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateAiSettingsInput) =>
      getApiClient().patch<AiSettingsDto>('/ai/settings', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'settings'] });
    },
  });
}

export function useDeleteAiConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(`/ai/conversations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'conversations'] });
    },
  });
}

export function useAiKnowledgeDocuments(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['ai', 'knowledge'],
    queryFn: () =>
      getApiClient().get<AiKnowledgeDocumentDto[]>('/ai/knowledge/documents'),
    enabled: canFetch,
  });
}

export function useUploadAiKnowledgeDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { file: File; title?: string; category?: string }) => {
      const form = new FormData();
      form.append('file', input.file);
      if (input.title) form.append('title', input.title);
      if (input.category) form.append('category', input.category);
      return getApiClient().postForm<AiKnowledgeDocumentDto>(
        '/ai/knowledge/documents',
        form,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'knowledge'] });
    },
  });
}

export function useDeleteAiKnowledgeDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(
        `/ai/knowledge/documents/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'knowledge'] });
    },
  });
}

// ── AI Credits ─────────────────────────────────────────────────────────

export interface AiCreditBalanceDto {
  tenantId: string;
  balance: string;
  totalPurchased: string;
  totalUsed: string;
  creditsPerPrompt: string;
  creditsPerToolCall: string;
  freeMonthlyCredits: string;
  lowBalanceThreshold: string;
}

export interface AiCreditPackDto {
  id: string;
  name: string;
  description: string | null;
  credits: string;
  bonusCredits: string;
  totalCredits: string;
  price: string;
  currency: string;
  badge: string | null;
}

export interface AiCreditTransactionDto {
  id: string;
  type: string;
  amount: string;
  balanceAfter: string;
  description: string;
  createdAt: string;
}

export function useAiCreditBalance(enabled = true) {
  return useQuery({
    queryKey: ['ai', 'credits', 'balance'],
    queryFn: () =>
      getApiClient().get<AiCreditBalanceDto>('/workspace/ai-credits/balance'),
    enabled,
    staleTime: 30_000,
  });
}

export function useAiCreditPacks(enabled = true) {
  return useQuery({
    queryKey: ['ai', 'credits', 'packs'],
    queryFn: () =>
      getApiClient().get<AiCreditPackDto[]>('/workspace/ai-credits/packs'),
    enabled,
  });
}

export function useAiCreditTransactions(enabled = true) {
  return useQuery({
    queryKey: ['ai', 'credits', 'transactions'],
    queryFn: () =>
      getApiClient().get<{
        items: AiCreditTransactionDto[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      }>('/workspace/ai-credits/transactions'),
    enabled,
  });
}

export interface AiCreditCheckoutSession {
  provider: 'paystack';
  sessionId: string;
  reference: string;
  accessCode: string;
  url: string;
  publicKey: string;
  email: string;
  amount: number;
  currency: string;
  packId: string;
  packName: string;
}

export function useInitiateAiCreditPurchase() {
  return useMutation({
    mutationFn: (input: { packId: string }) =>
      getApiClient().post<AiCreditCheckoutSession>(
        '/workspace/ai-credits/purchase/initiate',
        input,
      ),
  });
}

export function useVerifyAiCreditPurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { reference: string }) =>
      getApiClient().post<{
        success: boolean;
        transactionId: string;
        creditsAdded: string;
        balance: string;
        packName: string;
        amountPaid: string;
        currency: string;
      }>('/workspace/ai-credits/purchase/verify', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'credits'] });
    },
  });
}

// ---------------------------------------------------------------------------
// Bulk SMS
// ---------------------------------------------------------------------------

export interface BulkSmsWalletDto {
  id: string;
  balance: number;
  totalCredited: number;
  totalDebited: number;
  paystackPublicKey: string;
  paystackConfigured: boolean;
}

export interface BulkSmsWalletTxDto {
  id: string;
  type: string;
  amount: number;
  description: string;
  reference: string | null;
  externalRef?: string | null;
  createdAt: string;
}

export interface BulkSmsPhoneGroupDto {
  id: string;
  name: string;
  phoneNumbers: string;
  contactCount: number;
  createdAt: string;
}

export interface BulkSmsSenderIdDto {
  id: string;
  senderId: string;
  purpose: string;
  status: string;
  createdAt: string;
}

export interface BulkSmsPreviewDto {
  senderId: string;
  message: string;
  phoneNumbers: string;
  persons: number;
  pages: number;
  unitCost: number;
  retailPrice: number;
  networkSummary: Record<string, number>;
  walletBalance: number;
  hasEnoughBalance: boolean;
  shortfall: number;
}

export interface BulkSmsScheduleDto {
  id: string;
  senderId: string;
  message: string;
  recurrence: 'ONCE' | 'WEEKLY';
  recurrenceLabel: string;
  scheduledAt: string;
  nextRunAt: string;
  lastRunAt: string | null;
  lastRunError: string | null;
  status: string;
  createdAt: string;
  createdById: string | null;
  runCount: number;
}

export interface BulkSmsScheduleDetailDto extends BulkSmsScheduleDto {
  pages: number;
  recipientCount: number;
  estimatedCost: number;
  phoneNumbersResolved: string;
  phoneGroups: { id: string; name: string }[];
  recurrenceDays: number[];
  runs: {
    id: string;
    recipientCount: number;
    pages: number;
    cost: number;
    status: string;
    sentAt: string | null;
    createdAt: string;
  }[];
}

export interface BulkSmsHistoryItemDto {
  id: string;
  senderIdLabel: string;
  message: string;
  recipientCount: number;
  pages: number;
  cost: number;
  status: string;
  sentAt: string | null;
  createdAt: string;
}

export interface BulkSmsMessageDetailDto {
  id: string;
  senderIdLabel: string;
  message: string;
  pages: number;
  recipientCount: number;
  cost: number;
  status: string;
  gateway: string | null;
  sentAt: string | null;
  createdAt: string;
  sentById: string | null;
  recipients: { phone: string; status: string; detail?: string }[];
}

export function useBulkSmsWallet(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['bulksms', 'wallet'],
    queryFn: () => getApiClient().get<BulkSmsWalletDto>('/bulksms/wallet'),
    enabled: canFetch,
    staleTime: 15_000,
  });
}

export function useBulkSmsTransactions(page = 1, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['bulksms', 'wallet', 'transactions', page],
    queryFn: () =>
      getApiClient().get<{
        items: BulkSmsWalletTxDto[];
        total: number;
        page: number;
        pageSize: number;
      }>(`/bulksms/wallet/transactions?page=${page}`),
    enabled: canFetch,
  });
}

export function useBulkSmsPhoneGroups(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['bulksms', 'phone-groups'],
    queryFn: () =>
      getApiClient().get<BulkSmsPhoneGroupDto[]>('/bulksms/phone-groups'),
    enabled: canFetch,
  });
}

export function useBulkSmsSenderIds(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['bulksms', 'sender-ids'],
    queryFn: () =>
      getApiClient().get<BulkSmsSenderIdDto[]>('/bulksms/sender-ids'),
    enabled: canFetch,
  });
}

export function useBulkSmsPreview() {
  return useMutation({
    mutationFn: (input: {
      message: string;
      senderId: string;
      phoneGroupIds?: string[];
      phoneNumbers?: string;
    }) => getApiClient().post<BulkSmsPreviewDto>('/bulksms/preview', input),
  });
}

export function useBulkSmsSend() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      message: string;
      senderId: string;
      retailPrice: number;
      pages: number;
      persons: number;
      phoneNumbersResolved: string;
      phoneGroupIds?: string[];
      phoneNumbers?: string;
    }) => getApiClient().post('/bulksms/send', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulksms'] });
    },
  });
}

export function useBulkSmsSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      message: string;
      senderId: string;
      phoneGroupIds?: string[];
      phoneNumbers?: string;
      scheduledAt: string;
      recurrence: 'ONCE' | 'WEEKLY';
      recurrenceDays?: number[];
    }) => getApiClient().post('/bulksms/schedule', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulksms'] });
    },
  });
}

export function useBulkSmsSchedules(page = 1, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['bulksms', 'schedules', page],
    queryFn: () =>
      getApiClient().get<{
        items: BulkSmsScheduleDto[];
        total: number;
        page: number;
        pageSize: number;
        summary: {
          active: number;
          recurring: number;
          once: number;
          completed: number;
        };
      }>(`/bulksms/schedules?page=${page}`),
    enabled: canFetch,
  });
}

export function useBulkSmsScheduleDetail(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(id) && enabled);
  return useQuery({
    queryKey: ['bulksms', 'schedules', id],
    queryFn: () =>
      getApiClient().get<BulkSmsScheduleDetailDto>(`/bulksms/schedules/${id}`),
    enabled: canFetch,
  });
}

export function useBulkSmsCancelSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post(`/bulksms/schedules/${id}/cancel`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulksms', 'schedules'] });
    },
  });
}

export function useBulkSmsHistory(page = 1, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['bulksms', 'history', page],
    queryFn: () =>
      getApiClient().get<{
        items: BulkSmsHistoryItemDto[];
        total: number;
        page: number;
        pageSize: number;
        summary: {
          sent: number;
          failed: number;
          totalCost: number;
          totalRecipients: number;
        };
      }>(`/bulksms/history?page=${page}`),
    enabled: canFetch,
  });
}

export function useBulkSmsMessageDetail(id: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(id) && enabled);
  return useQuery({
    queryKey: ['bulksms', 'history', id],
    queryFn: () =>
      getApiClient().get<BulkSmsMessageDetailDto>(`/bulksms/history/${id}`),
    enabled: canFetch,
  });
}

export function useBulkSmsVerifyTopUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { reference: string; amount: number }) =>
      getApiClient().post('/bulksms/wallet/verify', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulksms', 'wallet'] });
    },
  });
}

export function useBulkSmsPaystackCharge(amount: number, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && amount >= 100);
  return useQuery({
    queryKey: ['bulksms', 'wallet', 'paystack-charge', amount],
    queryFn: () =>
      getApiClient().get<{ amount: number; fee: number; total: number }>(
        `/bulksms/wallet/paystack-charge?amount=${amount}`,
      ),
    enabled: canFetch,
  });
}

export function useCreateBulkSmsPhoneGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; phoneNumbers: string }) =>
      getApiClient().post<BulkSmsPhoneGroupDto>('/bulksms/phone-groups', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulksms', 'phone-groups'] });
    },
  });
}

export function useUpdateBulkSmsPhoneGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: {
      id: string;
      name: string;
      phoneNumbers: string;
    }) =>
      getApiClient().patch<BulkSmsPhoneGroupDto>(
        `/bulksms/phone-groups/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulksms', 'phone-groups'] });
    },
  });
}

export function useDeleteBulkSmsPhoneGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete(`/bulksms/phone-groups/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulksms', 'phone-groups'] });
    },
  });
}

export function useCreateBulkSmsSenderId() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { senderId: string; purpose: string }) =>
      getApiClient().post<BulkSmsSenderIdDto>('/bulksms/sender-ids', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulksms', 'sender-ids'] });
    },
  });
}

export function useRefreshBulkSmsSenderId() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<BulkSmsSenderIdDto>(
        `/bulksms/sender-ids/${id}/refresh`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulksms', 'sender-ids'] });
    },
  });
}

// ---------------------------------------------------------------------------
// Content Creator Suite
// ---------------------------------------------------------------------------

export interface ContentCreatorOverviewDto {
  range: string;
  period: { from: string; to: string };
  metrics: {
    connectedAccounts: number;
    postsPublished: number;
    scheduledPosts: number;
    drafts: number;
    failedPosts: number;
    pendingApprovals: number;
    engagement: number;
    reach: number;
    impressions: number;
    followers: number;
    growth: number;
  };
  upcomingPosts: Array<{
    id: string;
    title: string | null;
    scheduledAt: string | null;
    status: string;
  }>;
  contentRecommendations: string[];
  aiRecommendations: string[];
  recentActivity: Array<{
    id: string;
    action: string;
    resourceType: string;
    resourceId: string | null;
    createdAt: string;
  }>;
}

export interface ContentCreatorSocialProviderDto {
  platform: string;
  label: string;
  configured: boolean;
  missingEnvVars: string[];
  capabilities: Record<string, boolean>;
}

export interface ContentCreatorSocialAccountDto {
  id: string;
  platform: string;
  username: string | null;
  displayName: string | null;
  profileImageUrl: string | null;
  status: string;
  healthScore: number | null;
  healthMessage: string | null;
  connectedAt: string | null;
  lastSyncedAt: string | null;
  scopes: unknown;
}

export function useContentCreatorOverview(range = '30d', enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'overview', range],
    queryFn: () =>
      getApiClient().get<ContentCreatorOverviewDto>(
        `/content-creator/overview?range=${encodeURIComponent(range)}`,
      ),
    enabled: canFetch,
  });
}

export function useContentCreatorSocialProviders(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'social-providers'],
    queryFn: () =>
      getApiClient().get<ContentCreatorSocialProviderDto[]>(
        '/content-creator/social-accounts/providers',
      ),
    enabled: canFetch,
  });
}

export function useContentCreatorSocialAccounts(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'social-accounts'],
    queryFn: () =>
      getApiClient().get<ContentCreatorSocialAccountDto[]>(
        '/content-creator/social-accounts',
      ),
    enabled: canFetch,
  });
}

export function useStartContentCreatorOAuth() {
  return useMutation({
    mutationFn: (input: string | { platform: string; accountId?: string }) => {
      const platform = typeof input === 'string' ? input : input.platform;
      const body =
        typeof input === 'string'
          ? {}
          : { ...(input.accountId ? { accountId: input.accountId } : {}) };
      return getApiClient().post<{
        authorizationUrl: string;
        platform: string;
      }>(`/content-creator/social-accounts/connect/${platform}`, body);
    },
  });
}

export function useSyncContentCreatorPlatformAccounts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (platform: string) =>
      getApiClient().post<{
        accountCount: number;
        newlyConnectedCount: number;
        accounts: ContentCreatorSocialAccountDto[];
        warning?: string;
      }>(`/content-creator/social-accounts/sync/${platform}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-accounts'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'overview'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-account-health'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-account-groups'],
      });
    },
  });
}

export function useCompleteContentCreatorOAuth() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { code: string; state: string }) =>
      getApiClient().post<ContentCreatorSocialAccountDto>(
        '/content-creator/social-accounts/oauth/callback',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-accounts'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'overview'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-account-health'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-account-groups'],
      });
    },
  });
}

export function useDisconnectContentCreatorAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (accountId: string) =>
      getApiClient().delete<{ success: boolean }>(
        `/content-creator/social-accounts/${accountId}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-accounts'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'overview'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-account-health'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-account-groups'],
      });
    },
  });
}

export interface ContentCreatorSocialAccountHealthDto {
  id: string;
  platform: string;
  displayName: string | null;
  status: string;
  healthScore: number;
  healthMessage: string;
  tokenExpiresAt: string | null;
}

export interface ContentCreatorSocialAccountGroupDto {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  accounts: ContentCreatorSocialAccountDto[];
}

export function useContentCreatorSocialAccountHealth(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'social-account-health'],
    queryFn: () =>
      getApiClient().get<ContentCreatorSocialAccountHealthDto[]>(
        '/content-creator/social-accounts/health',
      ),
    enabled: canFetch,
  });
}

export function useContentCreatorSocialAccountGroups(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'social-account-groups'],
    queryFn: () =>
      getApiClient().get<ContentCreatorSocialAccountGroupDto[]>(
        '/content-creator/social-account-groups',
      ),
    enabled: canFetch,
  });
}

export function useCreateContentCreatorSocialAccountGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      name: string;
      description?: string;
      color?: string;
      accountIds?: string[];
    }) =>
      getApiClient().post<ContentCreatorSocialAccountGroupDto>(
        '/content-creator/social-account-groups',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-account-groups'],
      });
    },
  });
}

export function useUpdateContentCreatorSocialAccountGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      groupId: string;
      name?: string;
      description?: string | null;
      color?: string | null;
    }) =>
      getApiClient().patch<ContentCreatorSocialAccountGroupDto>(
        `/content-creator/social-account-groups/${input.groupId}`,
        {
          name: input.name,
          description: input.description,
          color: input.color,
        },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-account-groups'],
      });
    },
  });
}

export function useSetContentCreatorSocialAccountGroupMembers() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { groupId: string; accountIds: string[] }) =>
      getApiClient().put<ContentCreatorSocialAccountGroupDto>(
        `/content-creator/social-account-groups/${input.groupId}/members`,
        { accountIds: input.accountIds },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'social-account-groups'],
      });
    },
  });
}

export interface CreatorPostVariantDto {
  id: string;
  platform: string;
  platformLabel: string;
  caption: string | null;
  hook: string | null;
  hashtags: unknown;
  platformSettings: unknown;
  contentScore: number | null;
  version: number;
  media: Array<{
    id: string;
    mediaAssetId: string | null;
    url: string | null;
    mimeType: string | null;
    sortOrder: number;
  }>;
}

export interface CreatorPostDto {
  id: string;
  title: string | null;
  status: string;
  contentType: string;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  metadata: unknown;
  variants: CreatorPostVariantDto[];
  targets: Array<{
    id: string;
    accountId: string;
    platform: string;
    status: string;
    errorMessage: string | null;
    publishedAt: string | null;
    account: {
      id: string;
      platform: string;
      displayName: string | null;
      username: string | null;
      profileImageUrl: string | null;
    };
  }>;
}

export interface CreatorBrandKitDto {
  id: string;
  name: string;
  isDefault: boolean;
  voice: unknown;
  colors: unknown;
  fonts: unknown;
  logos: unknown;
  contentRules: unknown;
  templates: unknown;
}

export interface CreatorPostsListDto {
  items: CreatorPostDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function useCreatorPosts(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    platform?: string;
    contentType?: string;
    /** studio = Image/Video/Audio Studio; library = Create Content / AI Writer */
    origin?: 'studio' | 'library';
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.platform) searchParams.set('platform', params.platform);
  if (params?.contentType) searchParams.set('contentType', params.contentType);
  if (params?.origin) searchParams.set('origin', params.origin);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['content-creator', 'posts', params],
    queryFn: () =>
      getApiClient().get<CreatorPostsListDto>(
        `/content-creator/posts${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreatorPost(postId: string | undefined, enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(postId));
  return useQuery({
    queryKey: ['content-creator', 'posts', postId],
    queryFn: () =>
      getApiClient().get<CreatorPostDto>(`/content-creator/posts/${postId}`),
    enabled: canFetch,
  });
}

export function useCreateCreatorPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      getApiClient().post<CreatorPostDto>('/content-creator/posts', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content-creator', 'posts'] });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'overview'],
      });
    },
  });
}

export function useUpdateCreatorPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string } & Record<string, unknown>) =>
      getApiClient().patch<CreatorPostDto>(
        `/content-creator/posts/${id}`,
        input,
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['content-creator', 'posts'] });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'posts', variables.id],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'overview'],
      });
    },
  });
}

export function useDuplicateCreatorPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<CreatorPostDto>(
        `/content-creator/posts/${id}/duplicate`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content-creator', 'posts'] });
    },
  });
}

export function useDeleteCreatorPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(
        `/content-creator/posts/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content-creator', 'posts'] });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'overview'],
      });
    },
  });
}

export function useContentCreatorBrandKit(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'brand-kit'],
    queryFn: () =>
      getApiClient().get<CreatorBrandKitDto>('/content-creator/brand-kit'),
    enabled: canFetch,
  });
}

export function useUpdateContentCreatorBrandKit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      getApiClient().patch<CreatorBrandKitDto>(
        '/content-creator/brand-kit',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'brand-kit'],
      });
    },
  });
}

export function useGenerateCreatorContent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      getApiClient().post<{
        platforms: Array<{
          platform: string;
          caption?: string;
          hook?: string;
          hashtags?: string[];
        }>;
        creditsUsed: string;
        balanceAfter: string;
        savedPost: CreatorPostDto | null;
      }>('/content-creator/ai/generate', input),
    onSuccess: (data) => {
      if (data.savedPost) {
        queryClient.invalidateQueries({
          queryKey: ['content-creator', 'posts'],
        });
      }
    },
  });
}

export interface CreatorContentIdeaDto {
  id: string;
  title: string;
  hook: string;
  format: string;
  platforms: string[];
  angle: string;
  rationale: string;
  suggestedCta: string;
  hashtags: string[];
  priority: 'high' | 'medium' | 'low';
  seriesName?: string;
}

export interface CreatorContentIdeaThemeDto {
  name: string;
  description: string;
  ideaIds: string[];
}

export function useGenerateCreatorContentIdeas() {
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      getApiClient().post<{
        ideas: CreatorContentIdeaDto[];
        themes: CreatorContentIdeaThemeDto[];
        creditsUsed: string;
        balanceAfter: string;
      }>('/content-creator/ai/ideas', input),
  });
}

export interface CreatorExtractedSourceDto {
  url: string;
  title: string;
  excerpt: string;
  text: string;
  wordCount: number;
  truncated: boolean;
}

export function useExtractCreatorSource() {
  return useMutation({
    mutationFn: (input: { url: string }) =>
      getApiClient().post<CreatorExtractedSourceDto>(
        '/content-creator/sources/extract',
        input,
      ),
  });
}

export interface CreatorPublishStatusDto {
  postId: string;
  status: string;
  scheduledAt: string | null;
  publishedAt: string | null;
  summary: {
    total: number;
    published: number;
    failed: number;
    pending: number;
  };
  targets: Array<{
    id: string;
    accountId: string;
    platform: string;
    status: string;
    errorMessage: string | null;
    externalPostId: string | null;
    publishedAt: string | null;
    account: {
      id: string;
      platform: string;
      displayName: string | null;
      username: string | null;
      status: string;
    };
  }>;
  jobs: Array<{
    id: string;
    status: string;
    attemptCount: number;
    scheduledFor: string | null;
    lastError: string | null;
    accountId: string;
  }>;
}

export interface CreatorCalendarItemDto {
  id: string;
  title: string | null;
  status: string;
  contentType: string;
  scheduledAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
  platforms: string[];
  targets: Array<{
    id: string;
    accountId: string;
    platform: string;
    status: string;
    errorMessage: string | null;
    account: {
      id: string;
      platform: string;
      displayName: string | null;
      username: string | null;
    };
  }>;
  pendingJobs: Array<{
    id: string;
    status: string;
    scheduledFor: string | null;
    lastError: string | null;
    accountId: string;
  }>;
}

export interface CreatorScheduleSlotDto {
  id: string;
  platform: string | null;
  accountId: string | null;
  label: string | null;
  dayOfWeek: number;
  timeLocal: string;
  timezone: string;
  isActive: boolean;
  sortOrder: number;
  account?: {
    id: string;
    platform: string;
    displayName: string | null;
    username: string | null;
  } | null;
}

export function useCreatorPublishStatus(
  postId: string | undefined,
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(postId));
  return useQuery({
    queryKey: ['content-creator', 'posts', postId, 'publish-status'],
    queryFn: () =>
      getApiClient().get<CreatorPublishStatusDto>(
        `/content-creator/posts/${postId}/publish-status`,
      ),
    enabled: canFetch,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'publishing' || status === 'scheduled') {
        return 3000;
      }
      return false;
    },
  });
}

export function useScheduleCreatorPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: {
      id: string;
      scheduledAt?: string;
      useNextSlot?: boolean;
      platform?: string;
      accountId?: string;
      targetIds?: string[];
    }) =>
      getApiClient().post<CreatorPublishStatusDto>(
        `/content-creator/posts/${id}/schedule`,
        input,
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['content-creator', 'posts'] });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'posts', variables.id],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'calendar'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'overview'],
      });
    },
  });
}

export function usePublishCreatorPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: {
      id: string;
      targetIds?: string[];
      processImmediately?: boolean;
    }) =>
      getApiClient().post<CreatorPublishStatusDto>(
        `/content-creator/posts/${id}/publish`,
        input,
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['content-creator', 'posts'] });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'posts', variables.id],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'posts', variables.id, 'publish-status'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'calendar'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'overview'],
      });
    },
  });
}

export function useRetryCreatorPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<CreatorPublishStatusDto>(
        `/content-creator/posts/${id}/retry-failed`,
        {},
      ),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['content-creator', 'posts'] });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'posts', id],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'posts', id, 'publish-status'],
      });
    },
  });
}

export function useCancelCreatorSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<{ success: boolean }>(
        `/content-creator/posts/${id}/cancel-schedule`,
        {},
      ),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['content-creator', 'posts'] });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'posts', id],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'calendar'],
      });
    },
  });
}

export function useCreatorCalendar(
  params: { from: string; to: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams({
    from: params.from,
    to: params.to,
  });

  return useQuery({
    queryKey: ['content-creator', 'calendar', params],
    queryFn: () =>
      getApiClient().get<{
        from: string;
        to: string;
        items: CreatorCalendarItemDto[];
      }>(`/content-creator/calendar?${searchParams.toString()}`),
    enabled: canFetch,
  });
}

export function useCreatorScheduleSlots(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'schedule-slots'],
    queryFn: () =>
      getApiClient().get<CreatorScheduleSlotDto[]>(
        '/content-creator/schedule-slots',
      ),
    enabled: canFetch,
  });
}

export function useNextCreatorScheduleSlot(
  params?: { platform?: string; accountId?: string },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.platform) searchParams.set('platform', params.platform);
  if (params?.accountId) searchParams.set('accountId', params.accountId);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['content-creator', 'schedule-slots', 'next', params],
    queryFn: () =>
      getApiClient().get<{
        scheduledAt: string;
        slot: CreatorScheduleSlotDto | null;
        timezone: string;
        source: 'slot' | 'fallback';
      }>(
        `/content-creator/schedule-slots/next-available${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export function useCreatorAgentPrompts(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'agent', 'prompts'],
    queryFn: () =>
      getApiClient().get<{ prompts: string[] }>(
        '/content-creator/agent/prompts',
      ),
    enabled: canFetch,
  });
}

export function useCreatorAgentConversations(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'agent', 'conversations'],
    queryFn: () =>
      getApiClient().get<
        Array<{
          id: string;
          title: string;
          messageCount: number;
          lastMessagePreview: string | null;
          lastMessageAt: string;
          updatedAt: string;
          contextModule: string | null;
        }>
      >('/content-creator/agent/conversations'),
    enabled: canFetch,
  });
}

export function useCreatorAgentConversation(
  conversationId: string | undefined,
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled && Boolean(conversationId));
  return useQuery({
    queryKey: ['content-creator', 'agent', 'conversations', conversationId],
    queryFn: () =>
      getApiClient().get<AiConversationDetailDto>(
        `/content-creator/agent/conversations/${conversationId}`,
      ),
    enabled: canFetch,
  });
}

export function useCreatorAgentChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { conversationId?: string; message: string }) =>
      getApiClient().post<AiChatResponseDto>(
        '/content-creator/agent/chat',
        input,
      ),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'agent', 'conversations'],
      });
      queryClient.invalidateQueries({
        queryKey: [
          'content-creator',
          'agent',
          'conversations',
          data.conversationId,
        ],
      });
      queryClient.invalidateQueries({ queryKey: ['content-creator', 'posts'] });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'calendar'],
      });
    },
  });
}

export function useConfirmCreatorAgentAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      confirmationId,
      confirmed,
    }: {
      confirmationId: string;
      confirmed: boolean;
    }) =>
      getApiClient().post<{
        executed: boolean;
        message?: string;
        output?: unknown;
      }>(`/content-creator/agent/actions/${confirmationId}/confirm`, {
        confirmed,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'agent', 'conversations'],
      });
      queryClient.invalidateQueries({ queryKey: ['content-creator', 'posts'] });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'calendar'],
      });
    },
  });
}

export interface CreatorEngagementItemDto {
  id: string;
  platform: string;
  type: string;
  status: string;
  message: string;
  replyMessage: string | null;
  authorName: string | null;
  authorUsername: string | null;
  authorAvatarUrl: string | null;
  externalPostId: string | null;
  externalCreatedAt: string;
  readAt: string | null;
  repliedAt: string | null;
  post: { id: string; title: string | null; status: string } | null;
  account: {
    id: string;
    platform: string;
    displayName: string | null;
    username: string | null;
    profileImageUrl: string | null;
  };
}

export function useCreatorEngagementSummary(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'engagement', 'summary'],
    queryFn: () =>
      getApiClient().get<{
        unread: number;
        byPlatform: Array<{ platform: string; label: string; count: number }>;
        byType: Array<{ type: string; count: number }>;
      }>('/content-creator/engagement/summary'),
    enabled: canFetch,
  });
}

export function useCreatorEngagement(
  params?: {
    page?: number;
    limit?: number;
    status?: string;
    platform?: string;
    type?: string;
    accountId?: string;
    search?: string;
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.status) searchParams.set('status', params.status);
  if (params?.platform) searchParams.set('platform', params.platform);
  if (params?.type) searchParams.set('type', params.type);
  if (params?.accountId) searchParams.set('accountId', params.accountId);
  if (params?.search) searchParams.set('search', params.search);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['content-creator', 'engagement', params],
    queryFn: () =>
      getApiClient().get<PaginatedDto<CreatorEngagementItemDto>>(
        `/content-creator/engagement${query ? `?${query}` : ''}`,
      ),
    enabled: canFetch,
  });
}

export interface CreatorEngagementSyncResultDto {
  imported: number;
  accountCount: number;
  connectedAccountCount: number;
  automationRuns?: number;
  accounts: Array<{
    accountId: string;
    platform: string;
    displayName: string | null;
    accountStatus: string;
    imported: number;
    publishedPostCount: number;
    commentsFetched?: number;
    error?: string;
    hint?: string;
  }>;
}

export function useSyncCreatorEngagement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      getApiClient().post<CreatorEngagementSyncResultDto>(
        '/content-creator/engagement/sync',
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'engagement'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'analytics'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'intelligence'],
      });
    },
  });
}

export function useUpdateCreatorEngagement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: 'read' | 'archived' | 'hidden';
    }) =>
      getApiClient().patch<CreatorEngagementItemDto>(
        `/content-creator/engagement/${id}`,
        { status },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'engagement'],
      });
    },
  });
}

export function useReplyCreatorEngagement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, message }: { id: string; message: string }) =>
      getApiClient().post<CreatorEngagementItemDto>(
        `/content-creator/engagement/${id}/reply`,
        { message },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'engagement'],
      });
    },
  });
}

export interface CreatorMediaAssetDto {
  id: string;
  fileName: string;
  url: string;
  mimeType: string | null;
  fileSize: number | null;
  createdAt: string;
}

export interface CreatorMediaTemplateDto {
  id: string;
  name: string;
  type: 'quote_card' | 'carousel' | 'story' | 'post';
  platform?: string;
  config: Record<string, unknown>;
  previewMediaAssetId?: string;
  createdAt: string;
  updatedAt: string;
}

export function useCreatorMediaAssets(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    mimeCategory?: 'image' | 'video' | 'visual';
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.mimeCategory) {
    searchParams.set('mimeCategory', params.mimeCategory);
  }
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['content-creator', 'media', 'assets', params],
    queryFn: () =>
      getApiClient().get<{
        data: CreatorMediaAssetDto[];
        meta: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      }>(`/content-creator/media/assets${query ? `?${query}` : ''}`),
    enabled: canFetch,
  });
}

export function useCreatorMediaTemplates(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'media', 'templates'],
    queryFn: () =>
      getApiClient().get<{ templates: CreatorMediaTemplateDto[] }>(
        '/content-creator/media/templates',
      ),
    enabled: canFetch,
  });
}

export function useCreateCreatorMediaTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      getApiClient().post<CreatorMediaTemplateDto>(
        '/content-creator/media/templates',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'media', 'templates'],
      });
    },
  });
}

export function useDeleteCreatorMediaTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(
        `/content-creator/media/templates/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'media', 'templates'],
      });
    },
  });
}

export interface CreatorAnalyticsOverviewDto {
  range: string;
  period: { from: string; to: string };
  summary: {
    postsPublished: number;
    postsFailed: number;
    publishSuccessRate: number | null;
    totalEngagement: number;
    engagementGrowth: number;
    unreadEngagement: number;
    repliedEngagement: number;
    replyRate: number | null;
    connectedAccounts: number;
  };
  providerMetrics: {
    reach: number;
    impressions: number;
    followers: number;
    growth: number;
    synced: boolean;
    enabled: boolean;
    lastSyncedAt?: string | null;
  };
  platforms: Array<{
    platform: string;
    label: string;
    published: number;
    failed: number;
    engagement: number;
    successRate: number | null;
  }>;
  engagementByType: Array<{ type: string; count: number }>;
  dailyTrend: Array<{ date: string; count: number }>;
  topPosts: Array<{
    id: string;
    title: string | null;
    status: string;
    publishedAt: string | null;
    platforms: string[];
    platformLabels: string[];
    engagementCount: number;
    targetsPublished: number;
    targetsFailed: number;
    engagementInPeriod?: number;
  }>;
  recentEngagement: Array<{
    id: string;
    type: string;
    status: string;
    message: string;
    authorName: string | null;
    authorUsername: string | null;
    platform: string;
    platformLabel: string;
    externalCreatedAt: string;
    post: { id: string; title: string | null } | null;
    account: {
      platform: string;
      displayName: string | null;
      username: string | null;
    };
  }>;
  insights: string[];
}

export function useSyncCreatorAnalytics() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      getApiClient().post<{
        synced: number;
        failed: number;
        reach: number;
        impressions: number;
        followers: number;
        enabled: boolean;
        accounts: Array<{
          accountId: string;
          platform: string;
          synced: number;
          error?: string;
        }>;
      }>('/content-creator/analytics/sync', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'analytics'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'overview'],
      });
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'intelligence'],
      });
    },
  });
}

export function useCreatorAnalyticsOverview(range = '30d', enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'analytics', 'overview', range],
    queryFn: () =>
      getApiClient().get<CreatorAnalyticsOverviewDto>(
        `/content-creator/analytics/overview?range=${range}`,
      ),
    enabled: canFetch,
  });
}

export function useCreatorAnalyticsPosts(
  params?: {
    range?: string;
    limit?: number;
    sort?: 'engagement' | 'published';
  },
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const searchParams = new URLSearchParams();
  if (params?.range) searchParams.set('range', params.range);
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.sort) searchParams.set('sort', params.sort);
  const query = searchParams.toString();

  return useQuery({
    queryKey: ['content-creator', 'analytics', 'posts', params],
    queryFn: () =>
      getApiClient().get<{
        items: CreatorAnalyticsOverviewDto['topPosts'];
        range: string;
        period: { from: string; to: string };
      }>(`/content-creator/analytics/posts${query ? `?${query}` : ''}`),
    enabled: canFetch,
  });
}

export interface ContentCreatorSettingsDto {
  timezone: string;
  onboardingStep: number;
  onboardingCompletedAt: string | null;
  featureFlags: Record<string, boolean>;
  aiPermissionLevel: string;
  defaultBrandKitId: string | null;
  requireApproval: boolean;
}

export function useContentCreatorSettings(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'settings'],
    queryFn: () =>
      getApiClient().get<ContentCreatorSettingsDto>(
        '/content-creator/settings',
      ),
    enabled: canFetch,
  });
}

export function useUpdateContentCreatorSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      getApiClient().patch<ContentCreatorSettingsDto>(
        '/content-creator/settings',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'settings'],
      });
    },
  });
}

export function useCreateCreatorScheduleSlot() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      getApiClient().post<CreatorScheduleSlotDto>(
        '/content-creator/schedule-slots',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'schedule-slots'],
      });
    },
  });
}

export function useDeleteCreatorScheduleSlot() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(
        `/content-creator/schedule-slots/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'schedule-slots'],
      });
    },
  });
}

export interface CreatorApprovalItemDto {
  id: string;
  title: string | null;
  status: string;
  updatedAt: string;
  scheduledAt: string | null;
  platforms: string[];
  campaign: { id: string; name: string } | null;
}

export function useCreatorApprovals(status = 'pending_review', enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'approvals', status],
    queryFn: () =>
      getApiClient().get<{ items: CreatorApprovalItemDto[]; total: number }>(
        `/content-creator/approvals?status=${status}`,
      ),
    enabled: canFetch,
  });
}

export function useSubmitCreatorPostForReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().post<{ id: string; status: string }>(
        `/content-creator/posts/${id}/submit-for-review`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content-creator'] });
    },
  });
}

export function useApproveCreatorPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      getApiClient().post<{ id: string; status: string }>(
        `/content-creator/posts/${id}/approve`,
        { note },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content-creator'] });
    },
  });
}

export function useRejectCreatorPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      getApiClient().post<{ id: string; status: string }>(
        `/content-creator/posts/${id}/reject`,
        { reason },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content-creator'] });
    },
  });
}

export interface CreatorCampaignDto {
  id: string;
  name: string;
  description: string | null;
  objective: string | null;
  status: string;
  startsAt: string | null;
  endsAt: string | null;
  color: string | null;
  postCount: number;
  postStats: Record<string, number>;
}

export function useCreatorCampaigns(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'campaigns'],
    queryFn: () =>
      getApiClient().get<{ items: CreatorCampaignDto[] }>(
        '/content-creator/campaigns',
      ),
    enabled: canFetch,
  });
}

export function useCreateCreatorCampaign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      getApiClient().post<CreatorCampaignDto>(
        '/content-creator/campaigns',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'campaigns'],
      });
    },
  });
}

export function useDeleteCreatorCampaign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(
        `/content-creator/campaigns/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'campaigns'],
      });
    },
  });
}

export interface CreatorAutomationDto {
  id: string;
  name: string;
  description: string | null;
  triggerType: string;
  actionType: string;
  conditions: Record<string, unknown>;
  actionConfig: Record<string, unknown>;
  isActive: boolean;
}

export function useCreatorAutomations(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'automations'],
    queryFn: () =>
      getApiClient().get<{ items: CreatorAutomationDto[] }>(
        '/content-creator/automations',
      ),
    enabled: canFetch,
  });
}

export function useCreateCreatorAutomation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      getApiClient().post<CreatorAutomationDto>(
        '/content-creator/automations',
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'automations'],
      });
    },
  });
}

export function useUpdateCreatorAutomation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: {
      id: string;
      name?: string;
      description?: string;
      isActive?: boolean;
      conditions?: Record<string, unknown>;
      actionConfig?: Record<string, unknown>;
    }) =>
      getApiClient().patch<CreatorAutomationDto>(
        `/content-creator/automations/${id}`,
        input,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'automations'],
      });
    },
  });
}

export function useDeleteCreatorAutomation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getApiClient().delete<{ success: boolean }>(
        `/content-creator/automations/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['content-creator', 'automations'],
      });
    },
  });
}

export function useCreatorAutomationRuns(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'automations', 'runs'],
    queryFn: () =>
      getApiClient().get<
        Array<{
          id: string;
          automationId: string;
          automationName: string;
          engagementItemId: string | null;
          actionType: string;
          status: 'success' | 'failed' | 'skipped';
          message: string | null;
          createdAt: string;
        }>
      >('/content-creator/automations/runs'),
    enabled: canFetch,
  });
}

export function useCreatorIntelligence(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'intelligence'],
    queryFn: () =>
      getApiClient().get<{
        generatedAt: string;
        summary: {
          postsPublished: number;
          unreadEngagement: number;
          contentGaps: number;
          scheduleSlots: number;
          providerAnalyticsSynced: boolean;
          timezone: string;
        };
        recommendations: Array<{
          type: string;
          title: string;
          description: string;
          priority: 'high' | 'medium' | 'low';
          actionLabel?: string;
          actionHref?: string;
        }>;
        postingWindows: Array<CreatorScheduleSlotDto & { dayLabel?: string }>;
        publishPatterns: {
          bestHour: number | null;
          bestCount: number;
          hourlyDistribution: Array<{ hour: number; count: number }>;
        };
        contentGaps: Array<{
          platform: string;
          label: string;
          description: string;
        }>;
        topTopics: Array<{
          id: string;
          title: string | null;
          engagementCount: number;
          actionHref?: string;
        }>;
        hookIdeas: string[];
      }>('/content-creator/intelligence'),
    enabled: canFetch,
  });
}

export function useCreatorIntegrations(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['content-creator', 'integrations'],
    queryFn: () =>
      getApiClient().get<{
        socialProviders: Array<{
          platform: string;
          label: string;
          configured: boolean;
          connectedCount: number;
          missingEnvVars: string[];
        }>;
        summary: {
          connectedAccounts: number;
          configuredProviders: number;
          totalProviders: number;
        };
        automations: {
          activeCount: number;
          enabled: boolean;
          dmEnabled: boolean;
        };
      }>('/content-creator/integrations'),
    enabled: canFetch,
  });
}

export interface CreatorStudioModelDto {
  id: string;
  modelKey: string;
  displayName: string;
  domain: string;
  featureName: string;
  creditsPerGen: number;
  maxResolution: string | null;
  maxDurationSec: number;
  avgGenTimeSec: number;
  supportedResolutionIds: string[];
}

export interface CreatorStudioAspectRatioDto {
  id: string;
  name: string;
  ratio: string;
  usage: string | null;
}

export interface CreatorStudioJobDto {
  id: string;
  status: string;
  domain: string;
  featureName: string;
  modelKey: string;
  displayName: string;
  externalTaskId: string | null;
  creditsEstimate: number | null;
  creditsCharged: number | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
  estimatedSeconds: number | null;
  outputPostId: string | null;
  outputText?: string | null;
  outputPersonaId?: string | null;
  personaName?: string | null;
  providerAudioId?: string | null;
  output?: {
    postId?: string;
    mediaAssetId?: string;
    url: string;
    mimeType: string | null;
    fileName: string;
  };
}

export function useCreatorStudioModels(
  domain?: string,
  featureName?: string,
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const params = new URLSearchParams();
  if (domain) params.set('domain', domain);
  if (featureName) params.set('featureName', featureName);
  const query = params.toString();

  return useQuery({
    queryKey: ['content-creator', 'studio-models', domain, featureName],
    queryFn: () =>
      getApiClient().get<{
        items: CreatorStudioModelDto[];
        aspectRatios: CreatorStudioAspectRatioDto[];
      }>(`/content-creator/studios/models${query ? `?${query}` : ''}`),
    enabled: canFetch,
  });
}

export function useEnhanceCreatorStudioPrompt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      prompt: string;
      featureName: string;
      domain?: string;
      aspectRatio?: string;
      modelDisplayName?: string;
      target?: 'prompt' | 'lyrics';
    }) =>
      getApiClient().post<{ prompt: string }>(
        '/content-creator/studios/enhance-prompt',
        input,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai', 'credits'] });
    },
  });
}

export function useSubmitCreatorStudioGeneration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      registryEntryId: string;
      featureName: string;
      input: Record<string, unknown>;
      saveToPostId?: string;
    }) =>
      getApiClient().post<CreatorStudioJobDto>(
        '/content-creator/studios/generate',
        input,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['content-creator', 'studio-jobs'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['content-creator', 'posts'],
      });
      await queryClient.invalidateQueries({ queryKey: ['ai', 'credits'] });
    },
  });
}

export function useCreatorStudioJob(jobId: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(jobId) && enabled);
  return useQuery({
    queryKey: ['content-creator', 'studio-job', jobId],
    queryFn: () =>
      getApiClient().get<CreatorStudioJobDto>(
        `/content-creator/studios/jobs/${jobId}`,
      ),
    enabled: canFetch,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (!status) return false;
      return ['pending', 'submitted', 'processing'].includes(status)
        ? 6000
        : false;
    },
  });
}

export function useCreatorStudioJobs(
  params: {
    domain?: string;
    featureName?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {},
  enabled = true,
) {
  const canFetch = useAuthQueryEnabled(enabled);
  const search = new URLSearchParams();
  if (params.domain) search.set('domain', params.domain);
  if (params.featureName) search.set('featureName', params.featureName);
  if (params.status) search.set('status', params.status);
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  const query = search.toString();

  return useQuery({
    queryKey: ['content-creator', 'studio-jobs', params],
    queryFn: () =>
      getApiClient().get<{
        items: CreatorStudioJobDto[];
        meta: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      }>(`/content-creator/studios/jobs${query ? `?${query}` : ''}`),
    enabled: canFetch,
    staleTime: 0,
    refetchOnMount: 'always',
  });
}

export function useAttachCreatorStudioJobToPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      jobId: string;
      postId: string;
      platforms?: string[];
    }) =>
      getApiClient().post<{ success: boolean; postId: string }>(
        `/content-creator/studios/jobs/${input.jobId}/attach-to-post`,
        {
          postId: input.postId,
          platforms: input.platforms,
        },
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['content-creator', 'posts'],
      });
    },
  });
}

/** —— YouTube Thumbnail Studio (dedicated PoYo image + Claude pipeline) —— */

export type YoutubeThumbnailAspectRatioOption = {
  ratio: string;
  label: string;
  description?: string;
  imageSize?: { width: number; height: number };
};

export type YoutubeThumbnailCatalogDto = {
  aspectRatios: Array<string | YoutubeThumbnailAspectRatioOption>;
  emotions: string[];
  styles: string[];
  variationCounts: number[];
  creditsPerVariationEstimate: number;
  suggestTitleCredits?: number;
  textRenderingDefault: string;
  headlineModes: string[];
  modelTiers: string[];
  referenceMatchModes: string[];
  productVersion?: string;
};

export type YoutubeThumbnailHeadlineOption = {
  text: string;
  role: 'primary' | 'alternative' | 'experimental';
  reason: string;
};

export type YoutubeThumbnailSuggestHeadlinesDto = {
  headlines: string[];
  options: YoutubeThumbnailHeadlineOption[];
  source: 'headline_assistant' | 'legacy_fallback';
  creditsCharged?: number;
};

export type YoutubeThumbnailSubmitInput = {
  mode: 'idea' | 'image';
  topic: string;
  emotion: string;
  style: string;
  aspectRatio: string;
  variations?: 1 | 2 | 4;
  includeTextOverlay: boolean;
  headline?: string;
  headlineMode?: string;
  videoTitle?: string;
  audience?: string;
  userNotes?: string;
  imageUrl?: string;
  logoUrl?: string;
  referenceImageUrl?: string;
  referenceType?: string;
  referenceThumbnailUrl?: string;
  textRendering?: 'model' | 'dai-compositor';
  preservePerson: boolean;
  requestKey?: string;
};

export type YoutubeThumbnailSubmitResponseDto = {
  jobId: string;
  status: 'queued';
  creditEstimate: number;
  planId?: string;
  requestKey?: string;
};

export type YoutubeThumbnailVariationDto = {
  variationId: string;
  status: string;
  outputAssetId?: string | null;
  publicMessage?: string | null;
  qualityGate?: unknown;
};

export type YoutubeThumbnailJobDto = {
  jobId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  jobStatus?: string;
  outputUrls: string[];
  variations?: YoutubeThumbnailVariationDto[];
  progress?: {
    currentVariation?: number;
    totalVariations?: number;
    message?: string;
  } | null;
  creditEstimate?: number;
  error?: string;
  createdAt?: string;
  updatedAt?: string;
};

export function useYoutubeThumbnailCatalog(enabled = true) {
  const canFetch = useAuthQueryEnabled(enabled);
  return useQuery({
    queryKey: ['youtube-thumbnail', 'catalog'],
    queryFn: () =>
      getApiClient().get<YoutubeThumbnailCatalogDto>(
        '/youtube-thumbnail/catalog',
      ),
    enabled: canFetch,
    staleTime: 5 * 60_000,
  });
}

export function useSuggestYoutubeThumbnailHeadlines() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      topic: string;
      style?: string;
      emotion?: string;
      videoTitle?: string;
      intent?: 'suggest' | 'refine';
      existingHeadline?: string;
    }) =>
      getApiClient().post<YoutubeThumbnailSuggestHeadlinesDto>(
        '/youtube-thumbnail/suggest-headlines',
        input,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai', 'credits'] });
    },
  });
}

export function useSubmitYoutubeThumbnail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: YoutubeThumbnailSubmitInput) =>
      getApiClient().post<YoutubeThumbnailSubmitResponseDto>(
        '/youtube-thumbnail',
        input,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai', 'credits'] });
      await queryClient.invalidateQueries({
        queryKey: ['youtube-thumbnail', 'jobs'],
      });
    },
  });
}

export function useYoutubeThumbnailJob(jobId: string | null, enabled = true) {
  const canFetch = useAuthQueryEnabled(Boolean(jobId) && enabled);
  return useQuery({
    queryKey: ['youtube-thumbnail', 'job', jobId],
    queryFn: () =>
      getApiClient().get<YoutubeThumbnailJobDto>(
        `/youtube-thumbnail/jobs/${jobId}`,
      ),
    enabled: canFetch,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (!status) return false;
      return status === 'queued' || status === 'processing' ? 4000 : false;
    },
  });
}
