export interface TenantSettingsDto {
  name: string;
  slug: string;
  branding: {
    tagline?: string;
    primaryColor?: string;
    logoUrl?: string;
    faviconUrl?: string;
  };
  profile: {
    legalName?: string;
    supportEmail?: string;
    supportPhone?: string;
    websiteUrl?: string;
    address?: string;
    timezone?: string;
  };
  seo: {
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string;
    ogImageUrl?: string;
    allowIndexing?: boolean;
  };
  payments: {
    enabled?: boolean;
    paystackPublicKey?: string;
    hasSecretKey?: boolean;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  emailVerified: boolean;
}

export interface AuthTenant {
  id: string;
  slug: string;
  name: string;
}

export interface AuthSession {
  user: AuthUser;
  tenant: AuthTenant | null;
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
  sessionId: string;
}

export interface PropertyStatusOptionDto {
  id: string;
  slug: string;
  label: string;
  color: string;
  sortOrder: number;
  isDefault: boolean;
  isSystem: boolean;
  propertyCount?: number;
  createdAt?: string;
}

export interface PropertyImageDto {
  id: string;
  url: string;
  fileName: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface PropertySummaryDto {
  id: string;
  propertyCode: string | null;
  slug: string;
  name: string;
  description: string | null;
  type: string | null;
  city: string | null;
  state: string | null;
  country: string;
  listingPrice: string | null;
  rentalPrice: string | null;
  bedrooms: number | null;
  bathrooms: string | null;
  status: string;
  buildingCount: number;
  unitCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyDetailDto
  extends Omit<PropertySummaryDto, 'buildingCount' | 'unitCount'> {
  addressLine1: string | null;
  addressLine2: string | null;
  postalCode: string | null;
  areaSqft: string | null;
  yearBuilt: number | null;
  amenities: string[];
  latitude: string | null;
  longitude: string | null;
  metadata: Record<string, unknown>;
  images: PropertyImageDto[];
  buildings: Array<{
    id: string;
    name: string;
    floors: number | null;
    yearBuilt: number | null;
    unitCount: number;
  }>;
  owners: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    ownershipPct: string;
  }>;
}

export interface PaginatedDto<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AddonCatalogItemDto {
  id: string;
  slug: string;
  name: string;
  version: string;
  description: string | null;
  longDescription: string | null;
  businessBenefits: string[];
  price: string;
  visibility: string;
  isCore: boolean;
  dependencies: string[];
  relatedAddons: string[];
}

export interface TenantAddonDto {
  id: string;
  addonSlug: string;
  addonName: string;
  status: string;
  config: Record<string, unknown>;
  trialEndsAt: string | null;
  graceEndsAt: string | null;
  installedAt: string;
  activatedAt: string | null;
}

export interface MembershipAuthorizationDto {
  membershipId: string;
  roleSlugs: string[];
  permissions: string[];
}

export interface RegistryNavItemDto {
  id: string;
  label: string;
  href: string;
  icon?: string;
  permission?: string;
  addonSlug?: string;
  children?: RegistryNavItemDto[];
}

export interface RegistryWidgetDto {
  id: string;
  title: string;
  component: string;
  permission?: string;
  addonSlug?: string;
  defaultSize?: { w: number; h: number };
}

export interface AddonRegistrySnapshotDto {
  navigation: RegistryNavItemDto[];
  widgets: RegistryWidgetDto[];
}

export interface BillingProviderDto {
  provider: 'stripe' | 'paystack';
  name: string;
  enabled: boolean;
}

export interface CheckoutSessionDto {
  provider: 'stripe' | 'paystack';
  sessionId: string;
  url: string;
  reference?: string;
}

export interface CrmPipelineStageDto {
  id: string;
  slug: string;
  label: string;
  color: string;
  sortOrder: number;
  isDefault: boolean;
  isSystem: boolean;
  isWon: boolean;
  isLost: boolean;
  leadCount?: number;
  createdAt?: string;
}

export interface CrmContactDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  type: string;
  notes: string | null;
  leadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CrmLeadDto {
  id: string;
  title: string;
  contactId: string | null;
  contactName: string | null;
  pipelineStageId: string;
  pipelineStageLabel: string;
  pipelineStageColor: string;
  propertyId: string | null;
  propertyName: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  source: string;
  value: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CrmActivityDto {
  id: string;
  leadId: string | null;
  leadTitle: string | null;
  contactId: string | null;
  contactName: string | null;
  createdByMembershipId: string | null;
  createdByName: string | null;
  createdByEmail: string | null;
  type: string;
  subject: string;
  body: string | null;
  dueAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CrmPipelineStageStatDto {
  id: string;
  slug: string;
  label: string;
  color: string;
  count: number;
  value: string;
  isWon: boolean;
  isLost: boolean;
}

export interface CrmLeadSourceStatDto {
  source: string;
  count: number;
}

export interface CrmStatsDto {
  totalLeads: number;
  totalContacts: number;
  newLeadsThisMonth: number;
  openLeads: number;
  wonLeads: number;
  lostLeads: number;
  winRate: number;
  pipelineValue: string;
  avgDealValue: string;
  pipelineByStage: CrmPipelineStageStatDto[];
  leadsBySource: CrmLeadSourceStatDto[];
  recentLeads: CrmLeadDto[];
}

export interface CrmLocationDto {
  id: string;
  name: string;
  slug: string;
  code: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CrmInvoiceLineItemDto {
  id: string;
  productId: string | null;
  productName?: string | null;
  productSku?: string | null;
  description: string;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  taxAmount: string;
  lineTotal: string;
  sortOrder: number;
}

export interface CrmInvoiceDto {
  id: string;
  invoiceNumber: string;
  title: string;
  leadId: string | null;
  leadTitle: string | null;
  leadEmail: string | null;
  leadPhone: string | null;
  contactId: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  contactCompany: string | null;
  locationId: string | null;
  locationName: string | null;
  createdByName: string | null;
  publicToken: string;
  amount: string;
  discountAmount: string;
  taxAmount: string;
  totalAmount: string;
  paidAmount: string;
  status: string;
  invoiceDate: string | null;
  dueDate: string | null;
  issuedAt: string | null;
  paidAt: string | null;
  notes: string | null;
  lineItems?: CrmInvoiceLineItemDto[];
  createdAt: string;
  updatedAt: string;
  journalPosted?: boolean;
  journalEntryId?: string | null;
  journalEntryNumber?: string | null;
}

export interface CrmPaymentDto {
  id: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  leadId: string | null;
  leadTitle: string | null;
  contactId: string | null;
  contactName: string | null;
  amount: string;
  method: string;
  status: string;
  reference: string | null;
  paidAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  journalPosted?: boolean;
  journalEntryId?: string | null;
  journalEntryNumber?: string | null;
}

export interface CrmPaymentStatsDto {
  totalPayments: number;
  completedCount: number;
  pendingCount: number;
  failedCount: number;
  refundedCount: number;
  totalCollected: string;
  pendingAmount: string;
}

export interface CrmPaymentReceiptDto {
  html: string;
  filename: string;
}

export interface AccountingJournalEntryDto {
  id: string;
  entryNumber: string;
  entryDate: string;
  description: string;
  sourceType: string | null;
  sourceId: string | null;
  status: string;
  postedAt: string | null;
  voidedAt?: string | null;
  voidReason?: string | null;
  lines: Array<{
    id: string;
    accountId: string;
    accountCode: string;
    accountName: string;
    description: string | null;
    debit: string;
    credit: string;
  }>;
}

export interface AccountingJournalEntrySummaryDto {
  id: string;
  entryNumber: string;
  entryDate: string;
  description: string;
  sourceType: string | null;
  sourceId: string | null;
  status: string;
  postedAt: string | null;
  totalDebit: string;
  totalCredit: string;
}

export interface AccountingAccountDto {
  id: string;
  code: string;
  name: string;
  type: string;
  description: string | null;
  isSystem: boolean;
  isActive?: boolean;
  totalDebit?: string;
  totalCredit?: string;
  balance?: string;
  recentActivity?: Array<{
    id: string;
    entryId: string;
    entryNumber: string;
    entryDate: string;
    description: string | null;
    debit: string;
    credit: string;
  }>;
}

export interface AccountingOverviewDto {
  totalAssets: string;
  totalLiabilities: string;
  totalEquity: string;
  netIncome: string;
  postedEntries: number;
  draftEntries: number;
  unmatchedBankTransactions: number;
}

export interface AccountingTrialBalanceDto {
  asOf: string;
  rows: Array<{
    accountId: string;
    code: string;
    name: string;
    type: string;
    debit: string;
    credit: string;
  }>;
  totals: { debit: string; credit: string };
}

export interface AccountingGeneralLedgerDto {
  rows: Array<{
    id: string;
    entryId: string;
    entryNumber: string;
    entryDate: string;
    accountCode: string;
    accountName: string;
    description: string | null;
    debit: string;
    credit: string;
    runningBalance: string;
  }>;
}

export interface AccountingProfitLossDto {
  dateFrom: string | null;
  dateTo: string | null;
  revenue: Array<{
    accountId: string;
    code: string;
    name: string;
    amount: string;
  }>;
  expenses: Array<{
    accountId: string;
    code: string;
    name: string;
    amount: string;
  }>;
  totalRevenue: string;
  totalExpenses: string;
  netIncome: string;
}

export interface AccountingBalanceSheetDto {
  asOf: string;
  assets: Array<{
    accountId: string;
    code: string;
    name: string;
    balance: string;
  }>;
  liabilities: Array<{
    accountId: string;
    code: string;
    name: string;
    balance: string;
  }>;
  equity: Array<{
    accountId: string;
    code: string;
    name: string;
    balance: string;
  }>;
  totalAssets: string;
  totalLiabilities: string;
  totalEquity: string;
  totalLiabilitiesAndEquity: string;
}

export interface AccountingBankAccountDto {
  id: string;
  name: string;
  accountNumber: string | null;
  currency?: string;
  glAccountId: string;
  glAccountCode: string;
  glAccountName: string;
  openingBalance: string;
  isActive?: boolean;
}

export interface AccountingBankAccountSummaryDto
  extends AccountingBankAccountDto {
  unmatchedTransactions: number;
  unreconciledBookLines: number;
  bankBalance: string;
  bookBalance: string;
  difference: string;
}

export interface AccountingBankTransactionDto {
  id: string;
  bankAccountId: string;
  transactionDate: string;
  description: string;
  reference: string | null;
  type: string;
  amount: string;
  status: string;
  matchedEntryLineId: string | null;
  matchedEntryNumber?: string | null;
  matchedEntryDate?: string | null;
}

export interface AccountingUnreconciledLineDto {
  id: string;
  entryId: string;
  entryNumber: string;
  entryDate: string;
  description: string | null;
  debit: string;
  credit: string;
  amount: string;
}

export interface AccountingSettingsAccountSummaryDto {
  id: string;
  code: string;
  name: string;
  type: string;
}

export interface AccountingSettingsDto {
  cashAccountId: string | null;
  accountsReceivableAccountId: string | null;
  accountsPayableAccountId: string | null;
  revenueAccountId: string | null;
  vatAccountId: string | null;
  taxAccountId: string | null;
  discountAccountId: string | null;
  expenseAccountId: string | null;
  salaryAccountId: string | null;
  costOfGoodsSoldAccountId: string | null;
  cashAccount: AccountingSettingsAccountSummaryDto | null;
  accountsReceivableAccount: AccountingSettingsAccountSummaryDto | null;
  accountsPayableAccount: AccountingSettingsAccountSummaryDto | null;
  revenueAccount: AccountingSettingsAccountSummaryDto | null;
  vatAccount: AccountingSettingsAccountSummaryDto | null;
  taxAccount: AccountingSettingsAccountSummaryDto | null;
  discountAccount: AccountingSettingsAccountSummaryDto | null;
  expenseAccount: AccountingSettingsAccountSummaryDto | null;
  salaryAccount: AccountingSettingsAccountSummaryDto | null;
  costOfGoodsSoldAccount: AccountingSettingsAccountSummaryDto | null;
}

export interface AccountingPendingPostingDto {
  id: string;
  sourceType: 'crm_invoice' | 'crm_payment';
  reference: string;
  description: string;
  customerName: string | null;
  amount: string;
  transactionDate: string;
  status: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
}

export interface AccountingPendingPostingsSummaryDto {
  invoiceCount: number;
  paymentCount: number;
  totalCount: number;
}

export interface CrmInvoicePdfDto {
  pdf: string;
  filename: string;
  contentType: string;
}

export interface PublicCrmInvoiceDto {
  invoiceNumber: string;
  title: string;
  status: string;
  tenantName: string;
  invoiceDate: string | null;
  dueDate: string | null;
  totalAmount: string;
  paidAmount: string;
  balanceDue: string;
  lineItems: Array<{
    description: string;
    productName: string | null;
    quantity: string;
    unitPrice: string;
    lineTotal: string;
  }>;
  payment?: {
    enabled: boolean;
    ready?: boolean;
    paystackPublicKey: string | null;
    payerEmail: string | null;
  };
}

export interface PublicCrmInvoicePaymentInitDto {
  reference: string;
  accessCode: string;
  publicKey: string;
  amount: number;
  email: string;
}

export interface CrmInvoiceStatsDto {
  totalInvoices: number;
  draftCount: number;
  sentCount: number;
  partlyPaidCount: number;
  paidCount: number;
  overdueCount: number;
  outstandingAmount: string;
  paidAmount: string;
}

export interface CrmInvoiceStatusBreakdownDto {
  status: string;
  count: number;
  amount: string;
}

export interface CrmInvoiceRevenueTrendDto {
  month: string;
  label: string;
  invoiced: string;
  collected: string;
}

export interface CrmInvoiceTransactionDto {
  id: string;
  type: 'invoice' | 'payment';
  reference: string;
  customerName: string | null;
  amount: string;
  status: string;
  occurredAt: string;
}

export interface CrmInvoiceTopCustomerDto {
  id: string;
  name: string;
  kind: 'lead' | 'contact';
  invoiceCount: number;
  totalAmount: string;
}

export interface CrmInvoiceTopProductDto {
  id: string;
  name: string;
  sku: string;
  type: string;
  unitsSold: string;
  revenue: string;
}

export interface CrmInvoiceOverviewDto {
  stats: CrmInvoiceStatsDto;
  invoicesByStatus: CrmInvoiceStatusBreakdownDto[];
  revenueTrend: CrmInvoiceRevenueTrendDto[];
  recentTransactions: CrmInvoiceTransactionDto[];
  topCustomers: CrmInvoiceTopCustomerDto[];
  topProducts: {
    physical: CrmInvoiceTopProductDto[];
    service: CrmInvoiceTopProductDto[];
    virtual: CrmInvoiceTopProductDto[];
  };
}

export interface CrmProductCategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isDefault: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CrmProductImageDto {
  id: string;
  url: string;
  sortOrder: number;
  createdAt: string;
}

export interface CrmProductDto {
  id: string;
  categoryId: string | null;
  categoryName: string | null;
  sku: string;
  slug: string;
  name: string;
  description: string | null;
  type: string;
  unit: string;
  price: string;
  costPrice: string;
  trackInventory: boolean;
  quantityOnHand: string;
  lowStockThreshold: string | null;
  reorderPoint: string | null;
  reorderQuantity: string | null;
  downloadUrl: string | null;
  downloadFileUrl: string | null;
  images: CrmProductImageDto[];
  isActive: boolean;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock' | 'not_tracked';
  createdAt: string;
  updatedAt: string;
}

export interface CrmStockMovementDto {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  type: string;
  quantity: string;
  locationId: string | null;
  locationName: string | null;
  fromLocationId: string | null;
  fromLocationName: string | null;
  toLocationId: string | null;
  toLocationName: string | null;
  reference: string | null;
  notes: string | null;
  createdByName: string | null;
  createdAt: string;
}

export interface CrmInventoryAlertDto {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  type: string;
  message: string;
  quantityOnHand: string;
  threshold: string | null;
  acknowledgedAt: string | null;
  createdAt: string;
}

export interface CrmInventoryStatsDto {
  totalProducts: number;
  activeProducts: number;
  physicalCount: number;
  serviceCount: number;
  virtualCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  unacknowledgedAlerts: number;
  totalStockValue: string;
}

export interface HrDepartmentDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  parentName: string | null;
  isActive: boolean;
  employeeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface HrEmployeeDto {
  id: string;
  userId: string | null;
  isWorkspaceOwner: boolean;
  departmentId: string | null;
  departmentName: string | null;
  employeeNumber: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  status: string;
  hireDate: string | null;
  notes: string | null;
  gender: string | null;
  nationality: string | null;
  employmentType: string | null;
  educationLevel: string | null;
  degree: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postalCode: string | null;
  taxNumber: string | null;
  taxOffice: string | null;
  taxStatus: string | null;
  baseSalary: number | null;
  payFrequency: string | null;
  salaryCurrency: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HrEmployeeDocumentDto {
  id: string;
  type: string;
  fileName: string;
  url: string;
  mimeType: string | null;
  fileSize: number | null;
  createdAt: string;
}

export interface HrEmployeeStatusCountDto {
  status: string;
  count: number;
}

export interface HrLeaveByDepartmentDto {
  departmentId: string | null;
  departmentName: string;
  onLeaveCount: number;
  activeCount: number;
}

export interface HrDepartmentHeadcountDto {
  departmentId: string | null;
  departmentName: string;
  employeeCount: number;
  activeCount: number;
  onLeaveCount: number;
}

export interface HrEmployeeEntitlementsDto {
  leave: boolean;
  payroll: boolean;
  media: boolean;
}

export interface HrEmployeeLeaveSummaryDto {
  status: string;
  balanceDays: number | null;
  pendingRequests: number;
}

export interface HrEmployeePayrollSummaryDto {
  lastPayDate: string | null;
  payFrequency: string | null;
  currency: string | null;
  baseSalary: number | null;
}

export interface HrEmployeeProfileDto extends HrEmployeeDto {
  isSelfView: boolean;
  documents: HrEmployeeDocumentDto[];
  entitlements: HrEmployeeEntitlementsDto;
  leaveSummary: HrEmployeeLeaveSummaryDto | null;
  payrollSummary: HrEmployeePayrollSummaryDto | null;
}

export interface HrEmployeeMediaFolderDto {
  id: string;
  name: string;
  parentId: string | null;
  fileCount: number;
  subfolderCount: number;
}

export interface HrEmployeeMediaBreadcrumbDto {
  id: string;
  name: string;
}

export interface HrEmployeeMediaFileDto {
  id: string;
  fileName: string;
  url: string;
  mimeType: string | null;
  fileSize: number | null;
  folderId: string | null;
  source: 'media' | 'hr_document';
  documentType: string | null;
  createdAt: string;
}

export interface HrEmployeeMediaListingDto {
  breadcrumbs: HrEmployeeMediaBreadcrumbDto[];
  folders: HrEmployeeMediaFolderDto[];
  files: PaginatedDto<HrEmployeeMediaFileDto>;
}

export interface HrLeaveApplicationDto {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  status: string;
  reason: string | null;
  approvedByName: string | null;
  createdAt: string;
  canCancel?: boolean;
}

export interface LeaveTypeSummaryDto {
  leaveType: string;
  totalRemaining: number;
  totalAllocated: number;
}

export interface HrPublicHolidayDto {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

export interface LeaveOverviewDto {
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  onLeaveToday: number;
  totalApplications: number;
}

export interface HrLeaveTypeDto {
  id: string;
  name: string;
  defaultDays: number;
  isPaid: boolean;
  isActive: boolean;
}

export interface LeaveBalanceDto {
  employeeId: string;
  employeeName: string;
  leaveType: string;
  allocatedDays: number;
  usedDays: number;
  remainingDays: number;
}

export interface LeaveCalendarItemDto {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  status: string;
}

export interface HrPayslipDto {
  id: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  grossAmount: number;
  netAmount: number;
  currency: string;
  status: string;
  reference: string | null;
  createdAt: string;
}

export interface HrEmployeeAuditChangeDto {
  field: string;
  label: string;
  oldValue: string | null;
  newValue: string | null;
}

export interface HrEmployeeAuditLogDto {
  id: string;
  action: string;
  summary: string | null;
  changes: HrEmployeeAuditChangeDto[];
  actorUserId: string | null;
  actorName: string;
  createdAt: string;
}

export interface HrOverviewDto {
  totalEmployees: number;
  activeEmployees: number;
  totalDepartments: number;
  activeDepartments: number;
  statusBreakdown: HrEmployeeStatusCountDto[];
  leaveByDepartment: HrLeaveByDepartmentDto[];
  employeesByDepartment: HrDepartmentHeadcountDto[];
}

export interface AddonSubscriptionDto {
  id: string;
  addonSlug: string;
  addonName: string;
  provider: 'stripe' | 'paystack';
  status: string;
  externalSubscriptionId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}
