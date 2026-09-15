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

export interface PropertyLookupOptionDto {
  id: string;
  slug: string;
  label: string;
  description: string | null;
  sortOrder: number;
  isSystem: boolean;
  isActive: boolean;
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
  kind: string | null;
  category: string | null;
  city: string | null;
  state: string | null;
  country: string;
  listingPrice: string | null;
  rentalPrice: string | null;
  bedrooms: number | null;
  bathrooms: string | null;
  status: string;
  estateId: string | null;
  estateName: string | null;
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
    contactId: string | null;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    company: string | null;
    ownershipPct: string;
  }>;
}

export type LeaseStatusDto =
  | 'draft'
  | 'active'
  | 'expired'
  | 'terminated'
  | 'cancelled';

export type LeasePaymentTypeDto = 'rent' | 'deposit' | 'balance' | 'fee';
export type LeasePaymentMethodDto =
  | 'cash'
  | 'bank_transfer'
  | 'card'
  | 'cheque'
  | 'other';

export type UnitStatusDto = 'vacant' | 'occupied' | 'maintenance';

export interface UnitSummaryDto {
  id: string;
  buildingId: string;
  unitNumber: string;
  floor: number | null;
  bedrooms: number | null;
  bathrooms: string | null;
  sqft: number | null;
  rentAmount: string | null;
  status: UnitStatusDto;
}

export interface GeoStateDto {
  id: string;
  name: string;
}

export interface GeoLgaDto {
  id: string;
  stateId: string;
  name: string;
}

export interface ResidentDto {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string | null;
  phone: string | null;
  alternatePhone: string | null;
  profile: ResidentProfileDto;
  activeLeases: number;
}

export interface ResidentContactPersonDto {
  fullName: string;
  relationship?: string | null;
  phone: string;
  address?: string | null;
}

export interface ResidentProfileDto {
  title?: string | null;
  dateOfBirth?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  maritalStatus?:
    | 'single'
    | 'married'
    | 'divorced'
    | 'widowed'
    | 'other'
    | null;
  nationality?: string | null;
  stateOfOriginId?: string | null;
  lgaId?: string | null;
  stateOfOrigin?: string | null;
  lga?: string | null;
  currentAddress?: string | null;
  currentCity?: string | null;
  currentStateId?: string | null;
  currentState?: string | null;
  idType?:
    | 'nin'
    | 'passport'
    | 'drivers_license'
    | 'voters_card'
    | 'other'
    | null;
  idNumber?: string | null;
  occupation?: string | null;
  employerName?: string | null;
  employerAddress?: string | null;
  monthlyIncome?: number | null;
  numberOfOccupants?: number | null;
  nextOfKin?: ResidentContactPersonDto | null;
  emergencyContact?: ResidentContactPersonDto | null;
  previousLandlord?: {
    fullName?: string | null;
    phone?: string | null;
    address?: string | null;
  } | null;
  guarantor?: {
    fullName: string;
    phone: string;
    address?: string | null;
    occupation?: string | null;
  } | null;
}

export interface LeaseFeeLineItemDto {
  id: string;
  feeTypeOptionId: string | null;
  feeTypeSlug: string;
  label: string;
  amount: string;
  sortOrder: number;
}

export interface LeaseDto {
  id: string;
  unitId: string;
  residentId: string;
  unitNumber: string;
  residentName: string;
  startDate: string;
  endDate: string | null;
  rentAmount: string;
  depositAmount: string | null;
  amountPaidNow: string | null;
  amountPaid: string;
  depositPaid: string;
  rentPaid: string;
  feesDue: string;
  feesPaid: string;
  balanceDue: string;
  feeLineItems: LeaseFeeLineItemDto[];
  status: LeaseStatusDto;
  signedAt: string | null;
}

export interface TenancyFeeTypeOptionDto {
  id: string;
  slug: string;
  label: string;
  description: string | null;
  sortOrder: number;
  isSystem: boolean;
  isActive: boolean;
  isRefundable: boolean;
}

export interface LeasePaymentDto {
  id: string;
  leaseId: string;
  type: LeasePaymentTypeDto;
  amount: string;
  method: LeasePaymentMethodDto;
  reference: string | null;
  notes: string | null;
  paidAt: string;
  postedToGl: boolean;
}

export interface TenancySettingsDto {
  id: string;
  renewalReminderDays: number;
  rentDueReminderDays: number;
  noticePeriodDays: number;
  defaultLeaseTermMonths: number;
  postPaymentsToLedger: boolean;
  emailRenewalSubject: string | null;
  emailRenewalBody: string | null;
  emailRentDueSubject: string | null;
  emailRentDueBody: string | null;
  emailWelcomeSubject: string | null;
  emailWelcomeBody: string | null;
  smsRenewalTemplate: string | null;
  smsRentDueTemplate: string | null;
  smsWelcomeTemplate: string | null;
}

export type PropertyListingStatus =
  | 'draft'
  | 'published'
  | 'unpublished'
  | 'expired'
  | 'archived'
  | 'sold'
  | 'rented';

export type PropertyListingType = 'sale' | 'rent' | 'lease';

export interface PropertyListingSummaryDto {
  id: string;
  listingCode: string | null;
  slug: string;
  title: string;
  headline: string | null;
  listingType: PropertyListingType;
  status: PropertyListingStatus;
  price: string | null;
  rentalPrice: string | null;
  currency: string;
  isFeatured: boolean;
  featuredUntil: string | null;
  publishedAt: string | null;
  expiresAt: string | null;
  viewCount: number;
  inquiryCount: number;
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  estateName: string | null;
  city: string | null;
  state: string | null;
  kind: string | null;
  category: string | null;
  bedrooms: number | null;
  primaryImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyListingDetailDto extends PropertyListingSummaryDto {
  description: string | null;
  metadata: Record<string, unknown>;
  property: {
    id: string;
    name: string;
    propertyCode: string | null;
    slug: string;
    estateName: string | null;
    city: string | null;
    state: string | null;
    kind: string | null;
    category: string | null;
    bedrooms: number | null;
    bathrooms: string | null;
    areaSqft: string | null;
    images: PropertyImageDto[];
  };
}

export interface PublicPropertyListingDto extends PropertyListingDetailDto {
  tenantName: string | null;
}

export interface PropertyListingStatsDto {
  total: number;
  published: number;
  draft: number;
  featured: number;
  expiringSoon: number;
  totalViews: number;
  totalInquiries: number;
}

export interface PropertyStatusStatDto {
  slug: string;
  label: string;
  color: string;
  count: number;
}

export interface PropertyStatusStatsDto {
  total: number;
  byStatus: PropertyStatusStatDto[];
}

export interface PropertyOwnerDto {
  id: string;
  contactId: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  type: string | null;
  notes: string | null;
  propertyCount?: number;
}

export interface PropertyOwnerDetailDto extends PropertyOwnerDto {
  address: Record<string, unknown> | null;
  properties: Array<{
    propertyId: string;
    propertyName: string;
    propertyCode: string | null;
    ownershipPct: string;
    allocatedAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyOwnershipRecordDto {
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  ownerId: string;
  ownerName: string;
  ownerEmail: string | null;
  ownershipPct: string;
  allocatedAt: string;
  updatedAt: string;
}

export interface PropertyOwnershipEventDto {
  id: string;
  propertyId: string;
  propertyName: string;
  ownerId: string;
  ownerName: string;
  fromOwnerId: string | null;
  fromOwnerName: string | null;
  eventType: 'allocated' | 'updated' | 'transferred' | 'removed';
  ownershipPct: string;
  previousPct: string | null;
  notes: string | null;
  createdAt: string;
}

export interface PropertyCoOwnershipDto {
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  ownerCount: number;
  totalOwnershipPct: string;
  owners: Array<{
    ownerId: string;
    ownerName: string;
    ownershipPct: string;
  }>;
}

export interface PropertyOwnershipGroupedDto {
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  ownerCount: number;
  totalOwnershipPct: string;
  owners: Array<{
    ownerId: string;
    ownerName: string;
    ownerEmail: string | null;
    ownershipPct: string;
    allocatedAt: string;
  }>;
}

export interface PropertyOwnershipOverviewDto {
  ownerCount: number;
  activeRecords: number;
  coOwnedProperties: number;
  recentTransfers: number;
  pendingRequests: number;
  requestsByStatus: Array<{ status: string; count: number }>;
  requestsByType: Array<{ type: string; count: number }>;
  auditActivityTrend: Array<{ date: string; label: string; count: number }>;
}

export interface PropertyOwnershipDocumentDto {
  id: string;
  documentType: string;
  documentLabel: string;
  fileName: string;
  url: string;
  downloadUrl: string;
  mimeType: string | null;
  fileSize: number | null;
  propertyId?: string;
  ownerId?: string | null;
  requestId?: string | null;
  eventId?: string | null;
  createdAt: string;
}

export interface PropertyOwnershipRequestSummaryDto {
  id: string;
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  requestType: 'allocation' | 'deallocation' | 'update' | 'transfer';
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  notes: string | null;
  rejectionReason: string | null;
  documentCount: number;
  requestedBy: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyOwnershipRequestDetailDto
  extends PropertyOwnershipRequestSummaryDto {
  payload: Record<string, unknown>;
  requestedByUserId: string;
  reviewedByUserId: string | null;
  documents: PropertyOwnershipDocumentDto[];
  allocationContacts?: Array<{
    contactId: string;
    contactName: string;
    email: string | null;
    ownershipPct: number;
  }>;
  transferDetails?: {
    fromOwnerId: string;
    fromOwnerName: string;
    toOwnerId: string;
    toOwnerName: string;
    ownershipPct: number;
  };
}

export interface PropertyOwnershipAuditLogDto {
  id: string;
  propertyId: string | null;
  propertyName: string | null;
  propertyCode: string | null;
  ownerId: string | null;
  ownerName: string | null;
  requestId: string | null;
  eventId: string | null;
  action: string;
  summary: string;
  metadata: Record<string, unknown>;
  actor: { id: string; name: string; email: string } | null;
  createdAt: string;
}

export interface TenantAuditTrailEntryDto {
  id: string;
  source: string;
  addonSlug: string;
  module: string;
  action: string;
  summary: string;
  actorName: string | null;
  actorEmail: string | null;
  entityLabel: string | null;
  createdAt: string;
}

export interface ContactOwnedPropertyDto {
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  city: string | null;
  state: string | null;
  status: string;
  ownershipPct: string;
  allocatedAt: string;
  ownerId: string;
}

export interface ContactOwnershipDocumentsDto {
  contactId: string;
  documents: PropertyOwnershipDocumentDto[];
}

export interface PropertyOwnershipDocumentsListDto {
  documents: PropertyOwnershipDocumentDto[];
}

export interface PropertyAllocationResultDto {
  propertyId: string;
  records: PropertyOwnershipRecordDto[];
  documents: PropertyOwnershipDocumentDto[];
}

export interface PropertyEstateSummaryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  city: string | null;
  state: string | null;
  country: string;
  isActive: boolean;
  propertyCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyEstateDetailDto extends PropertyEstateSummaryDto {
  properties: Array<{
    id: string;
    propertyCode: string | null;
    name: string;
    city: string | null;
    state: string | null;
    status: string;
  }>;
}

export interface PropertyEstateCountStatDto {
  key: string;
  label: string;
  count: number;
}

export interface PropertyEstateMonthlyTrendDto {
  month: string;
  label: string;
  invoiced: string;
  paid: string;
  revenue: string;
}

export interface PropertyEstateRecentPaymentDto {
  id: string;
  amount: string;
  paidAt: string | null;
  invoiceNumber: string | null;
  propertyName: string | null;
  method: string;
}

export interface PropertyEstatePortfolioOverviewDto {
  propertyCount: number;
  activePropertyCount: number;
  buildingCount: number;
  unitCount: number;
  occupiedUnits: number;
  vacantUnits: number;
  maintenanceUnits: number;
  activeLeases: number;
  occupancyRate: number;
  monthlyLeaseRevenue: string;
  totalListingValue: string;
  totalRentalValue: string;
  propertyStatusBreakdown: PropertyEstateCountStatDto[];
  unitStatusBreakdown: PropertyEstateCountStatDto[];
}

export interface PropertyEstateCrmOverviewDto {
  leadCount: number;
  invoiceCount: number;
  paymentCount: number;
  totalInvoiced: string;
  totalPaid: string;
  totalOutstanding: string;
  invoiceStatusBreakdown: PropertyEstateCountStatDto[];
  monthlyTrend: PropertyEstateMonthlyTrendDto[];
  recentPayments: PropertyEstateRecentPaymentDto[];
}

export interface PropertyEstateAccountingOverviewDto {
  postedRevenue: string;
  pendingRevenue: string;
  journalEntryCount: number;
  monthlyRevenueTrend: Array<{
    month: string;
    label: string;
    revenue: string;
  }>;
}

export interface PropertyEstateOverviewDto {
  estateId: string;
  estateName: string;
  portfolio: PropertyEstatePortfolioOverviewDto;
  crm: PropertyEstateCrmOverviewDto | null;
  accounting: PropertyEstateAccountingOverviewDto | null;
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
  billingInterval?: 'month' | 'year';
  trialDays?: number;
  annualDiscountType?: 'rate' | 'fixed';
  annualDiscount?: number;
}

export interface TenantAddonDto {
  id: string;
  addonSlug: string;
  addonName: string;
  status: string;
  config: Record<string, unknown>;
  trialEndsAt: string | null;
  graceEndsAt: string | null;
  currentPeriodEnd?: string | null;
  installedAt: string;
  activatedAt: string | null;
}

export interface MembershipAuthorizationDto {
  membershipId: string;
  roleSlugs: string[];
  permissions: string[];
}

export interface RoleSummaryDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissionSlugs: string[];
  kind?: 'custom' | 'system' | 'addon';
  addonSlug?: string | null;
  assignable?: boolean;
  removable?: boolean;
  isOverride?: boolean;
  editable?: boolean;
  source?: 'global' | 'tenant';
}

export interface PermissionDefinitionDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  module: string;
}

export interface MembershipAccessMemberDto {
  membershipId: string;
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isOwner: boolean;
  status: string;
  roles: RoleSummaryDto[];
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
  accessCode?: string;
  publicKey?: string;
  email?: string;
  amount?: number;
  currency?: string;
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

export interface CrmContactStatsDto {
  totalContacts: number;
  clientCount: number;
  leadCount: number;
  vendorCount: number;
  otherCount: number;
  withLeads: number;
  withCompany: number;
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
  meansOfIdentification: string | null;
  idNumber: string | null;
  profilePictureUrl: string | null;
  leadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CrmContactDocumentDto {
  id: string;
  contactId: string;
  documentType: string;
  documentLabel: string;
  fileName: string;
  url: string;
  downloadUrl: string;
  mimeType: string | null;
  fileSize: number | null;
  createdAt: string;
}

export interface BulkImportResultDto {
  created: number;
  failed: Array<{ index: number; errors: string[] }>;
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
  sourceType:
    | 'crm_invoice'
    | 'crm_payment'
    | 'project_expense'
    | 'project_income'
    | 'payroll_run'
    | 'lease_payment';
  reference: string;
  description: string;
  customerName: string | null;
  amount: string;
  transactionDate: string;
  status: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  projectId: string | null;
  projectName: string | null;
  paymentMethod?: string | null;
}

export interface AccountingPendingPostingsSummaryDto {
  invoiceCount: number;
  paymentCount: number;
  projectExpenseCount: number;
  projectIncomeCount: number;
  payrollRunCount: number;
  leasePaymentCount: number;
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
  housingAllowance: number | null;
  transportAllowance: number | null;
  annualRentPaid: number | null;
  nhfEnabled: boolean;
  nhisEnabled: boolean;
  payFrequency: string | null;
  salaryCurrency: string | null;
  accountName: string | null;
  bankName: string | null;
  accountNumber: string | null;
  sortCode: string | null;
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
  isLocked: boolean;
  isUnlocked: boolean;
}

export interface HrEmployeeMediaBreadcrumbDto {
  id: string;
  name: string;
}

export type MediaFileCategory =
  | 'image'
  | 'pdf'
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'other';

export interface HrEmployeeMediaFileDto {
  id: string;
  fileName: string;
  url: string | null;
  mimeType: string | null;
  fileSize: number | null;
  folderId: string | null;
  source: 'media' | 'hr_document';
  documentType: string | null;
  fileCategory: MediaFileCategory;
  isLocked: boolean;
  isUnlocked: boolean;
  createdAt: string;
}

export interface HrEmployeeMediaListingDto {
  breadcrumbs: HrEmployeeMediaBreadcrumbDto[];
  folders: HrEmployeeMediaFolderDto[];
  files: PaginatedDto<HrEmployeeMediaFileDto>;
  lockedFolderId?: string | null;
}

export interface HrEmployeeMediaShareDto {
  id: string;
  permission: string;
  ownerEmployeeId?: string;
  ownerEmployeeName?: string;
  ownerEmployeeNumber?: string | null;
  sharedWithEmployeeId?: string;
  sharedWithEmployeeName?: string;
  sharedWithEmployeeNumber?: string | null;
  folder: { id: string; name: string; isLocked?: boolean } | null;
  file: { id: string; fileName: string; isLocked?: boolean } | null;
  createdAt: string;
}

export interface MediaLibraryEmployeeDto {
  id: string;
  firstName: string;
  lastName: string;
  employeeNumber: string | null;
  isSelf: boolean;
}

export interface TenantMediaShareDto {
  id: string;
  permission: string;
  sharedByName?: string;
  sharedWithMembershipId?: string;
  sharedWithEmployeeId?: string;
  sharedWithName?: string;
  folder: { id: string; name: string; isLocked?: boolean } | null;
  file: { id: string; fileName: string; isLocked?: boolean } | null;
  createdAt: string;
}

export interface MediaShareTargetDto {
  employeeId: string;
  membershipId?: string | null;
  label: string;
  email: string;
  description?: string;
  hasPlatformAccess?: boolean;
}

export interface MediaUnlockResponseDto {
  unlockToken: string;
  expiresInSeconds: number;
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
  isAccruable: boolean;
  genderApplicability: 'both' | 'male' | 'female';
  accrualFrequency: 'weekly' | 'monthly' | 'annual' | null;
  accrualDays: number | null;
}

export interface LeaveBalanceDto {
  employeeId: string;
  employeeName: string;
  leaveType: string;
  allocatedDays: number;
  usedDays: number;
  pendingDays: number;
  remainingDays: number;
  isAccruable: boolean;
  genderApplicability: 'both' | 'male' | 'female';
}

export interface LeaveCalendarItemDto {
  id: string;
  employeeId: string;
  employeeName: string;
  departmentName: string | null;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  status: string;
  reason: string | null;
}

export interface HrPayslipDto {
  id: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  grossAmount: number;
  netAmount: number;
  payeAmount?: number;
  pensionEmployee?: number;
  pensionEmployer?: number;
  nhfAmount?: number;
  nhisAmount?: number;
  rentRelief?: number;
  taxableIncome?: number;
  breakdown?: unknown;
  currency: string;
  status: string;
  reference: string | null;
  employeeId?: string;
  employeeName?: string | null;
  employeeNumber?: string | null;
  departmentName?: string | null;
  payrollRunId?: string | null;
  createdAt: string;
}

export interface PayrollGlAccountDto {
  id: string;
  code: string;
  name: string;
  type: string;
  label: string;
}

export interface PayrollSettingsDto {
  taxRegime: string;
  taxMethod: string;
  payFrequency: string;
  pensionCalcBase: string;
  enablePension: boolean;
  enableNhf: boolean;
  enableNhis: boolean;
  minimumWageMonthly: number;
  pensionEmployeeRate: number;
  pensionEmployerRate: number;
  nhfRate: number;
  nhisEmployeeRate: number;
  glSalaryExpense: string | null;
  glSalaryPayable: string | null;
  glPayePayable: string | null;
  glPensionPayable: string | null;
  glNhfPayable: string | null;
  glNhisPayable: string | null;
}

export interface PayrollTaxBandDto {
  id: string;
  minAnnual: number;
  maxAnnual: number | null;
  rate: number;
  sortOrder: number;
  description: string | null;
  isActive: boolean;
}

export interface PayrollTaxReliefDto {
  id: string;
  name: string;
  code: string;
  reliefType: string;
  value: number;
  annualCap: number | null;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface PayrollStatutoryDeductionDto {
  id: string;
  name: string;
  code: string;
  employeeRate: number;
  employerRate: number;
  calcBase: string;
  monthlyCap: number | null;
  description: string | null;
  isActive: boolean;
}

export interface SalaryStructureComponentDto {
  id: string;
  name: string;
  componentType: string;
  calcMethod: string;
  value: number;
  taxable: boolean;
  sortOrder: number;
  amount: number;
}

export interface SalaryStructureDto {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNumber: string | null;
  departmentName: string | null;
  effectiveDate: string;
  basicSalary: number;
  grossSalary: number;
  notes: string | null;
  status: string;
  allowanceCount: number;
  deductionCount: number;
  components: SalaryStructureComponentDto[];
  createdAt: string;
}

export interface PayrollEmployeeOptionDto {
  id: string;
  firstName: string;
  lastName: string;
  employeeNumber: string | null;
  departmentName: string | null;
  jobTitle: string | null;
}

export interface NigeriaPayeBreakdownDto {
  basicSalary: number;
  housingAllowance: number;
  transportAllowance: number;
  otherAllowances: number;
  monthlyGross: number;
  pensionableEmoluments: number;
  pensionEmployee: number;
  pensionEmployer: number;
  nhf: number;
  nhis: number;
  annualGross: number;
  annualRentRelief: number;
  annualStatutoryDeductions: number;
  annualTaxableIncome: number;
  annualPaye: number;
  monthlyPaye: number;
  monthlyNetPay: number;
  taxExemptReason: string | null;
  taxRegime: string;
}

export interface PayrollRunDto {
  id: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  status: string;
  label: string | null;
  description: string | null;
  notes: string | null;
  postedToGl: boolean;
  employeeCount: number;
  totalGross: number;
  totalNet: number;
  totalPaye: number;
  approvedAt: string | null;
  paidAt: string | null;
  createdAt: string;
  journalPosted?: boolean;
  journalEntryId?: string | null;
  journalEntryNumber?: string | null;
}

export interface PayrollRunDetailDto extends PayrollRunDto {
  payslips: HrPayslipDto[];
}

export interface PayrollOverviewDto {
  taxRegime: string;
  activeEmployees: number;
  pendingRuns: number;
  latestRun: PayrollRunDto | null;
  paidThisMonth: {
    count: number;
    gross: number;
    net: number;
    paye: number;
  };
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

export interface HrAttendanceSettingsDto {
  workDayStart: string;
  workDayEnd: string;
  timezone: string;
  allowRemoteAttendance: boolean;
  allowedIpAddresses: string[];
  enforceWorkHours: boolean;
  standardWorkMinutes: number;
  workDayLabel: string;
}

export interface HrAttendanceSessionDto {
  id: string;
  clockInAt: string;
  clockOutAt: string | null;
  elapsedSeconds: number;
}

export interface HrAttendanceTodayDto {
  linked: boolean;
  employeeId?: string;
  employeeName?: string;
  isClockedIn?: boolean;
  settings?: HrAttendanceSettingsDto;
  todayWorkDate?: string;
  currentSession?: HrAttendanceSessionDto | null;
  lastClockOutAt?: string | null;
  todayWorkedSeconds?: number;
  progressPercent?: number;
  canClockIn?: boolean;
  canClockOut?: boolean;
  message?: string;
}

export interface HrAttendanceEntryDto {
  id: string;
  employeeId: string;
  employeeName: string;
  departmentName: string | null;
  workDate: string;
  clockInAt: string;
  clockOutAt: string | null;
  clockInIp: string | null;
  clockOutIp: string | null;
  status: 'open' | 'closed';
  workedSeconds: number;
}

export interface HrAttendanceDailyTrendDto {
  date: string;
  sessions: number;
  totalWorkedMinutes: number;
}

export interface HrAttendanceOverviewDto {
  clockedInNow: number;
  sessionsToday: number;
  closedSessionsToday: number;
  averageWorkedMinutesToday: number;
  standardWorkMinutes: number;
  dailyTrend: HrAttendanceDailyTrendDto[];
}

export interface HrClockActionDto {
  id: string;
  clockInAt: string;
  clockOutAt?: string;
  workedSeconds?: number;
  message: string;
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

export interface ProjectsOverviewDto {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  overdueProjects: number;
  totalTasks: number;
  openTasks: number;
  overdueTasks: number;
  myOpenTasks: number;
  pendingMilestones: number;
  upcomingMilestones: number;
  projectsByStatus: ProjectCountStatDto[];
  tasksByStatus: ProjectCountStatDto[];
  projectsByPriority: ProjectCountStatDto[];
  taskCompletionTrend: ProjectMonthlyTrendDto[];
}

export interface ProjectCountStatDto {
  key: string;
  label: string;
  count: number;
}

export interface ProjectMonthlyTrendDto {
  month: string;
  label: string;
  completed: number;
  created: number;
}

export interface ProjectMilestonesOverviewDto {
  total: number;
  pending: number;
  completed: number;
  overdue: number;
}

export interface ProjectSummaryDto {
  id: string;
  code: string | null;
  name: string;
  status: string;
  priority: string;
  propertyId: string | null;
  propertyName: string | null;
  startDate: string | null;
  dueDate: string | null;
  progressPercent: number;
  color: string | null;
  managerEmployeeId: string | null;
  managerName: string | null;
  estimatedCost: number | null;
  actualCost: number | null;
  currency: string;
  taskCount: number;
  completedTaskCount: number;
  memberCount: number;
  createdAt: string;
}

export interface ProjectDetailDto extends ProjectSummaryDto {
  description: string | null;
  budget: number | null;
  completedAt: string | null;
  completedByName: string | null;
  milestones: ProjectMilestoneDto[];
  members: ProjectMemberDto[];
  recentTasks: ProjectTaskDto[];
}

export interface ProjectMilestoneDto {
  id: string;
  projectId: string;
  projectName?: string;
  name: string;
  description: string | null;
  dueDate: string | null;
  status: string;
  sortOrder: number;
  completedAt: string | null;
  progressPercent: number;
  taskCount?: number;
  completedTaskCount?: number;
}

export interface ProjectMilestoneDetailDto extends ProjectMilestoneDto {
  tasks: ProjectTaskDto[];
}

export interface ProjectMemberDto {
  id: string;
  projectId: string;
  employeeId: string | null;
  membershipId: string | null;
  role: string;
  status: 'active' | 'disengaged';
  disengagedAt: string | null;
  employeeName: string | null;
  employeeNumber: string | null;
  jobTitle: string | null;
  employeePhotoUrl: string | null;
}

export interface ProjectScheduleMilestoneDto {
  id: string;
  name: string;
  dueDate: string | null;
  status: string;
  progressPercent: number;
}

export interface ProjectScheduleTaskDto {
  id: string;
  title: string;
  startDate: string | null;
  dueDate: string | null;
  status: string;
  milestoneId: string | null;
  milestoneName: string | null;
}

export interface ProjectScheduleDto {
  projectId: string;
  name: string;
  startDate: string | null;
  dueDate: string | null;
  milestones: ProjectScheduleMilestoneDto[];
  tasks: ProjectScheduleTaskDto[];
}

export interface ProjectTaskDto {
  id: string;
  projectId: string;
  projectName?: string;
  milestoneId: string | null;
  milestoneName?: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assigneeEmployeeIds: string[];
  assigneeNames: string[];
  assignedByName: string | null;
  startDate: string | null;
  dueDate: string | null;
  sortOrder: number;
  estimatedHours: number | null;
  completedAt: string | null;
  completedByName: string | null;
  commentCount?: number;
  canUpdateStatus?: boolean;
  createdAt: string;
}

export interface ProjectTaskDetailDto extends ProjectTaskDto {
  comments: ProjectTaskCommentDto[];
}

export interface ProjectTaskCommentDto {
  id: string;
  taskId: string;
  body: string;
  authorName: string | null;
  createdAt: string;
}

export interface ProjectBoardColumnDto {
  status: string;
  label: string;
  tasks: ProjectTaskDto[];
  total: number;
  hasMore: boolean;
}

export interface CrmPipelineColumnDto {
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
  total: number;
  hasMore: boolean;
}

export interface ProjectExpenseDto {
  id: string;
  projectId: string;
  projectName?: string;
  reference: string;
  description: string;
  vendorName: string | null;
  amount: string;
  expenseDate: string;
  paymentMethod: string;
  status: string;
  expenseAccountId: string | null;
  notes: string | null;
  journalPosted: boolean;
  journalEntryId: string | null;
  journalEntryNumber: string | null;
  createdAt: string;
}

export interface ProjectIncomeDto {
  id: string;
  projectId: string;
  projectName?: string;
  reference: string;
  description: string;
  payerName: string | null;
  amount: string;
  incomeDate: string;
  status: string;
  revenueAccountId: string | null;
  notes: string | null;
  journalPosted: boolean;
  journalEntryId: string | null;
  journalEntryNumber: string | null;
  createdAt: string;
}

export interface ProjectFinanceSummaryDto {
  projectId: string;
  currency: string;
  budget: number | null;
  estimatedCost: number | null;
  actualCost: number | null;
  totalExpenses: string;
  totalIncome: string;
  netPosition: string;
  approvedExpenseCount: number;
  receivedIncomeCount: number;
  pendingLedgerCount: number;
}

export interface CalendarEntryDto {
  id: string;
  title: string;
  description: string | null;
  type: 'event' | 'reminder';
  category:
    | 'work'
    | 'personal'
    | 'schedule'
    | 'property'
    | 'maintenance'
    | 'meeting'
    | 'finance'
    | 'compliance'
    | 'travel';
  startAt: string;
  endAt: string;
  allDay: boolean;
  location: string | null;
  reminderMinutesBefore: number | null;
  color: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMemberDto {
  membershipId: string;
  userId: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  avatarUrl: string | null;
  role: 'member' | 'admin';
}

export interface ChatAttachmentDto {
  id: string;
  mediaFileId: string;
  fileName: string;
  mimeType: string | null;
  fileSize: number | null;
  url: string;
}

export interface ChatMessageDto {
  id: string;
  roomId: string;
  body: string;
  createdAt: string;
  sender: ChatMemberDto;
  attachments: ChatAttachmentDto[];
  /** True when other participants have read up to/past this message. */
  readByPeers: boolean;
}

export interface ChatRoomDto {
  id: string;
  type: 'dm' | 'group';
  name: string | null;
  title: string;
  updatedAt: string;
  unreadCount: number;
  /** Earliest peer last-read cursor used for receipts (ISO). */
  peerReadAt: string | null;
  members: ChatMemberDto[];
  lastMessage: ChatMessageDto | null;
}

export interface ChatUnreadSummaryDto {
  totalUnread: number;
  rooms: Array<{ roomId: string; unreadCount: number }>;
}

export type OfficeMemoKind = 'memo' | 'circular' | 'notice' | 'directive';
export type OfficeMemoPriority = 'normal' | 'urgent' | 'confidential';
export type OfficeMemoStatus = 'draft' | 'published' | 'archived';
export type OfficeMemoAudience = 'all_staff' | 'departments' | 'members';
export type OfficeMemoFolder = 'inbox' | 'sent' | 'drafts';

export interface OfficeMemoPersonDto {
  membershipId: string;
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  displayName: string;
}

export interface OfficeMemoDepartmentDto {
  id: string;
  name: string;
}

export interface OfficeMemoListItemDto {
  id: string;
  referenceNo: string;
  kind: OfficeMemoKind;
  priority: OfficeMemoPriority;
  status: OfficeMemoStatus;
  audience: OfficeMemoAudience;
  subject: string;
  requiresAcknowledgement: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: OfficeMemoPersonDto;
  unread: boolean;
  acknowledged: boolean;
  recipientCount: number;
  acknowledgedCount: number;
}

export interface OfficeMemoDetailDto extends OfficeMemoListItemDto {
  body: string;
  departments: OfficeMemoDepartmentDto[];
  myReadAt: string | null;
  myAcknowledgedAt: string | null;
  canAcknowledge: boolean;
  canEdit: boolean;
  canArchive: boolean;
}

export interface OfficeMemoDirectoryDto {
  members: OfficeMemoPersonDto[];
  departments: OfficeMemoDepartmentDto[];
}

export interface OfficeMemoFolderCountsDto {
  inbox: number;
  inboxUnread: number;
  sent: number;
  drafts: number;
}

export interface InAppNotificationDto {
  id: string;
  tenantId: string;
  userId: string;
  membershipId: string | null;
  category: string;
  type: string;
  title: string;
  body: string | null;
  href: string | null;
  addonSlug: string | null;
  metadata: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface InAppNotificationListDto {
  unreadCount: number;
  items: InAppNotificationDto[];
}

export interface LogisticsPartyDto {
  name: string;
  phone: string;
  email: string | null;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string | null;
  state: string | null;
  lga: string | null;
  country: string;
  lat: number | null;
  lng: number | null;
}

export interface LogisticsShipmentItemDto {
  id: string;
  description: string;
  quantity: number;
  weightKg: number | null;
  declaredValue: number | null;
}

export interface LogisticsTrackingEventDto {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  location: string | null;
  reason: string | null;
  notes: string | null;
  actorLabel: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
}

export interface LogisticsShipmentDto {
  id: string;
  trackingNumber: string;
  shipmentReference: string | null;
  orderReference: string | null;
  status: string;
  priority: string;
  packageType: string;
  packageDescription: string | null;
  quantity: number;
  weightKg: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  declaredValue: number | null;
  deliveryFee: number;
  insuranceFee: number;
  codAmount: number;
  paymentStatus: string;
  codStatus: string;
  codCollectedAmount: number;
  codCollectedAt: string | null;
  codCollectedByRiderId: string | null;
  codPaymentMethod: string | null;
  codSettledAt: string | null;
  currencyCode: string;
  currentLocation: string | null;
  assignedRiderId: string | null;
  assignedRider: LogisticsRiderSummaryDto | null;
  currentHubId: string | null;
  currentHub: LogisticsHubSummaryDto | null;
  destinationZoneId: string | null;
  destinationZone: LogisticsZoneSummaryDto | null;
  deliveryAttemptCount: number;
  sender: LogisticsPartyDto;
  recipient: LogisticsPartyDto;
  pickupAt: string | null;
  expectedDeliveryAt: string | null;
  actualDeliveryAt: string | null;
  notes: string | null;
  specialInstructions: string | null;
  failureReason: string | null;
  items: LogisticsShipmentItemDto[];
  events?: LogisticsTrackingEventDto[];
  createdAt: string;
  updatedAt: string;
}

export interface LogisticsRiderSummaryDto {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  status: string;
  vehicleType: string;
}

export interface LogisticsRiderDto extends LogisticsRiderSummaryDto {
  riderCode: string | null;
  email: string | null;
  address: string | null;
  hubId: string | null;
  vehicleRegistration: string | null;
  vehicleModel: string | null;
  licenseNumber: string | null;
  licenseExpiry: string | null;
  idType: string | null;
  idNumber: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  bankName: string | null;
  bankAccountName: string | null;
  bankAccountNumber: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LogisticsHubSummaryDto {
  id: string;
  name: string;
  code: string;
  status: string;
  city: string | null;
  state: string | null;
}

export interface LogisticsHubDto extends LogisticsHubSummaryDto {
  phone: string | null;
  email: string | null;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  lga: string | null;
  country: string;
  managerName: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface LogisticsZoneSummaryDto {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  baseDeliveryFee: number;
}

export interface LogisticsZoneDto extends LogisticsZoneSummaryDto {
  state: string | null;
  lga: string | null;
  coverageDescription: string | null;
  additionalFee: number;
  estimatedHours: number | null;
  hubId: string | null;
  hub: LogisticsHubSummaryDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface LogisticsDeliveryRunDto {
  id: string;
  runNumber: string;
  status: string;
  riderId: string | null;
  rider: LogisticsRiderSummaryDto | null;
  hubId: string | null;
  hub: LogisticsHubSummaryDto | null;
  vehicleLabel: string | null;
  notes: string | null;
  startedAt: string | null;
  completedAt: string | null;
  distanceKm: number | null;
  successfulCount: number;
  failedCount: number;
  codCollectedAmount: number;
  shipmentCount: number;
  shipments: Array<{
    id: string;
    trackingNumber: string;
    status: string;
    recipientName: string;
    sortOrder: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface LogisticsDispatchBoardDto {
  pendingPickup: number;
  readyForDispatch: number;
  outForDelivery: number;
  unassigned: number;
  availableRiders: number;
  activeRuns: number;
}

export interface LogisticsSettingsDto {
  trackingPrefix: string;
  currencyCode: string;
  defaultCountry: string;
  allowCod: boolean;
  requireWeight: boolean;
  requireDimensions: boolean;
  allowInsurance: boolean;
  maxDeliveryAttempts: number;
  requirePodSignature: boolean;
  requirePodPhoto: boolean;
  requirePodOtp: boolean;
  defaultBaseFee: number;
  pricePerKg: number;
  pricePerKm: number;
  expressSurcharge: number;
  sameDaySurcharge: number;
  insuranceRatePercent: number;
  defaultCommissionType: string;
  defaultCommissionValue: number;
  mapProvider: string;
  enableLiveRiderTracking: boolean;
  defaultMapLat: number;
  defaultMapLng: number;
  defaultMapZoom: number;
}

export interface LogisticsPricingRuleDto {
  id: string;
  name: string;
  originZoneId: string | null;
  destinationZoneId: string | null;
  originZone: LogisticsZoneSummaryDto | null;
  destinationZone: LogisticsZoneSummaryDto | null;
  packageType: string | null;
  priority: string | null;
  minWeightKg: number | null;
  maxWeightKg: number | null;
  basePrice: number;
  pricePerKg: number;
  pricePerKm: number;
  expressSurcharge: number;
  sameDaySurcharge: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LogisticsPricingQuoteDto {
  currencyCode: string;
  deliveryFee: number;
  insuranceFee: number;
  totalFee: number;
  breakdown: {
    base: number;
    weight: number;
    distance: number;
    prioritySurcharge: number;
    zoneAdditional: number;
    insurance: number;
  };
  matchedRuleId: string | null;
  matchedRuleName: string | null;
}

export interface LogisticsCodOverviewDto {
  pendingAmount: number;
  collectedAmount: number;
  settledAmount: number;
  outstandingHeld: number;
  pendingCount: number;
  collectedCount: number;
  settledCount: number;
}

export interface LogisticsCodShipmentDto {
  id: string;
  trackingNumber: string;
  status: string;
  recipientName: string;
  codAmount: number;
  codCollectedAmount: number;
  codStatus: string;
  codPaymentMethod: string | null;
  assignedRider: LogisticsRiderSummaryDto | null;
  codCollectedAt: string | null;
  codSettledAt: string | null;
}

export interface LogisticsCodTransactionDto {
  id: string;
  shipmentId: string;
  trackingNumber: string;
  riderId: string | null;
  type: string;
  status: string;
  amount: number;
  paymentMethod: string | null;
  notes: string | null;
  createdAt: string;
}

export interface LogisticsRiderCommissionDto {
  id: string;
  riderId: string;
  rider: LogisticsRiderSummaryDto | null;
  shipmentId: string;
  trackingNumber: string;
  amount: number;
  commissionType: string;
  rateOrValue: number;
  status: string;
  notes: string | null;
  earnedAt: string;
  paidAt: string | null;
}

export interface LogisticsOverviewDto {
  totalShipments: number;
  byStatus: Record<string, number>;
  pendingPickup: number;
  inTransit: number;
  outForDelivery: number;
  delivered: number;
  failed: number;
  returned: number;
  cancelled: number;
  /** Shipment counts */
  codPending: number;
  codCollected: number;
  /** Fee revenue (delivery + insurance), excluding cancelled */
  revenue: number;
  deliveryFeeRevenue: number;
  insuranceFeeRevenue: number;
  /** COD money movement */
  codPendingAmount: number;
  codCollectedAmount: number;
  codSettledAmount: number;
  codOutstandingHeld: number;
  /** Rider commission ledger */
  commissionPendingAmount: number;
  commissionApprovedAmount: number;
  commissionPaidAmount: number;
  activeRiders: number;
  activeHubs: number;
  activeZones: number;
}

export interface LogisticsContactDto {
  id: string;
  role: string;
  name: string;
  phone: string;
  email: string | null;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string | null;
  state: string | null;
  lga: string | null;
  country: string;
  lat: number | null;
  lng: number | null;
  notes: string | null;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LogisticsContactShipmentActivityDto {
  id: string;
  trackingNumber: string;
  status: string;
  partyRole: 'sender' | 'recipient' | 'both';
  counterpartName: string;
  counterpartPhone: string;
  origin: string;
  destination: string;
  deliveryFee: number;
  insuranceFee: number;
  codAmount: number;
  declaredValue: number | null;
  assignedRider: { id: string; fullName: string } | null;
  createdAt: string;
  actualDeliveryAt: string | null;
}

export interface LogisticsContactProfileDto {
  contact: LogisticsContactDto;
  summary: {
    totalShipments: number;
    asSender: number;
    asRecipient: number;
    delivered: number;
    inTransit: number;
    failedOrReturned: number;
    totalDeliveryFees: number;
    totalInsuranceFees: number;
    totalCodAmount: number;
    totalDeclaredValue: number;
    firstShipmentAt: string | null;
    lastShipmentAt: string | null;
  };
  shipments: {
    data: LogisticsContactShipmentActivityDto[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
}

export interface LogisticsPublicTrackingDto {
  trackingNumber: string;
  status: string;
  statusLabel: string;
  currentLocation: string | null;
  origin: string | null;
  destination: string | null;
  originCoords: { lat: number; lng: number } | null;
  destinationCoords: { lat: number; lng: number } | null;
  expectedDeliveryAt: string | null;
  pickupAt: string | null;
  actualDeliveryAt: string | null;
  packageDescription: string | null;
  events: Array<{
    status: string;
    statusLabel: string;
    location: string | null;
    notes: string | null;
    createdAt: string;
  }>;
  branding: {
    tenantName: string;
    logoUrl: string | null;
    primaryColor: string | null;
    contactPhone: string | null;
    contactEmail: string | null;
  };
}

export interface LogisticsMapMarkerDto {
  id: string;
  kind: string;
  label: string;
  lat: number;
  lng: number;
  meta?: Record<string, string | number | null>;
}

export interface LogisticsMapViewDto {
  center: { lat: number; lng: number };
  zoom: number;
  markers: LogisticsMapMarkerDto[];
  distanceKm: number | null;
}

export interface LogisticsMapConfigDto {
  mapProvider: string;
  enableLiveRiderTracking: boolean;
  defaultCenter: { lat: number; lng: number };
  defaultZoom: number;
  providers: {
    map: { id: string; label: string };
    geocoding: { id: string };
    routing: { id: string };
  };
}

export interface LogisticsGeocodeResultDto {
  lat: number;
  lng: number;
  displayName: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
}

export interface PropertyAgentDto {
  id: string;
  agentCode: string | null;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  status: string;
  employeeId: string | null;
  contactId: string | null;
  commissionCalcMethod: 'flat' | 'rate';
  commissionValue: string;
  commissionTrigger: 'payment_received' | 'sale_closed';
  bankName: string | null;
  bankAccountName: string | null;
  bankAccountNumber: string | null;
  notes: string | null;
  activeAssignments?: number;
  accruedCommissionTotal?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyAgentCommissionPropertySummaryDto {
  propertyId: string | null;
  propertyName: string | null;
  propertyCode: string | null;
  city: string | null;
  listingId: string | null;
  listingTitle: string | null;
  transactionCount: number;
  totalBaseAmount: string;
  totalCommission: string;
  pendingCommission: string;
  paidCommission: string;
  lastAccruedAt: string | null;
}

export interface PropertyAgentProfileDto {
  agent: PropertyAgentDto & {
    specialization: string | null;
    licenseNumber: string | null;
  };
  stats: {
    totalCommissionEarned: string;
    pendingCommission: string;
    paidCommission: string;
    totalTransactions: number;
    completedTransactions: number;
    propertiesWithCommission: number;
    totalValueCompleted: string;
    estimatedCommission: string;
    commissionRate: number | null;
  };
  properties: PropertyAgentCommissionPropertySummaryDto[];
  employee: {
    id: string;
    fullName: string;
    email: string | null;
    jobTitle: string | null;
    roles: string[];
  } | null;
}

export interface PropertyAgentOverviewDto {
  activeAgents: number;
  activeAssignments: number;
  accruedCommissions: { count: number; total: string };
  approvedCommissions: { count: number; total: string };
  paidThisMonth: { count: number; total: string };
  recentCommissions: PropertyAgentCommissionDto[];
}

export interface PropertyAgentAssignmentDto {
  id: string;
  agentId: string;
  agentName: string;
  propertyId: string | null;
  propertyName: string | null;
  listingId: string | null;
  listingTitle: string | null;
  leadId: string | null;
  role: string;
  status: string;
  commissionCalcMethod: 'flat' | 'rate' | null;
  commissionValue: string | null;
  commissionTrigger: 'payment_received' | 'sale_closed' | null;
  assignedAt: string;
  completedAt: string | null;
  notes: string | null;
  createdAt: string;
}

export interface PropertyAgentCommissionDto {
  id: string;
  agentId: string;
  agentName: string;
  assignmentId: string | null;
  propertyId: string | null;
  propertyName: string | null;
  listingId: string | null;
  listingTitle: string | null;
  sourceType: string;
  sourceId: string | null;
  reference: string;
  description: string | null;
  baseAmount: string;
  calcMethod: 'flat' | 'rate';
  calcValue: string;
  commissionAmount: string;
  currency: string;
  status: string;
  payoutId: string | null;
  accruedAt: string;
  approvedAt: string | null;
  paidAt: string | null;
  notes: string | null;
  createdAt: string;
}

export interface PropertyAgentPayoutDto {
  id: string;
  agentId: string;
  agentName: string;
  reference: string;
  totalAmount: string;
  currency: string;
  status: string;
  paidAt: string | null;
  notes: string | null;
  commissionCount?: number;
  createdAt: string;
}

export interface PropertyAgentVisitDto {
  id: string;
  agentId: string;
  agentName: string;
  assignmentId: string | null;
  propertyId: string | null;
  propertyName: string | null;
  listingId: string | null;
  listingTitle: string | null;
  outcome: string;
  visitedAt: string;
  notes: string | null;
  createdAt: string;
}

export interface PropertyAgentTerritoryDto {
  id: string;
  agentId: string;
  agentName: string;
  name: string;
  description: string | null;
  estateId: string | null;
  estateName: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowTypeDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: string | null;
  isActive: boolean;
  routingMode: string;
  referencePrefix: string;
  requiresFinancialProcessing: boolean;
  requiresAccountingAddon: boolean;
  rules: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowStepDto {
  id: string;
  stepOrder: number;
  status: string;
  assigneeEmployeeId: string;
  assigneeName: string | null;
  dueAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface WorkflowActionDto {
  id: string;
  actionType: string;
  actorMembershipId: string;
  actorEmployeeId: string | null;
  actorName: string | null;
  previousStatus: string;
  newStatus: string;
  comment: string | null;
  reason: string | null;
  nextAssigneeEmployeeId: string | null;
  createdAt: string;
}

export interface WorkflowAttachmentDto {
  id: string;
  fileName: string;
  filePath: string;
  mimeType: string | null;
  fileSize: number | null;
  mediaFileId: string | null;
  createdAt: string;
}

export interface WorkflowRequestSummaryDto {
  id: string;
  referenceNumber: string;
  workflowTypeId: string;
  workflowTypeCode: string;
  workflowTypeName: string;
  status: string;
  title: string;
  amount: string | null;
  currency: string;
  requesterEmployeeId: string | null;
  requesterName: string | null;
  currentAssigneeEmployeeId: string | null;
  currentAssigneeName: string | null;
  submittedAt: string | null;
  finallyApprovedAt: string | null;
  lockVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowRequestDetailDto extends WorkflowRequestSummaryDto {
  description: string | null;
  payload: Record<string, unknown>;
  departmentId: string | null;
  requesterMembershipId: string;
  version: number;
  requiresFinancialProcessing: boolean;
  financialStatus: string;
  completedAt: string | null;
  steps: WorkflowStepDto[];
  actions: WorkflowActionDto[];
  attachments: WorkflowAttachmentDto[];
}

export interface WorkflowAuthorizationLimitDto {
  id: string;
  workflowTypeId: string | null;
  employeeId: string | null;
  roleSlug: string | null;
  designation: string | null;
  departmentId: string | null;
  currency: string;
  minAmount: string | null;
  maxAmount: string | null;
  isUnlimited: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowDelegationDto {
  id: string;
  delegatorEmployeeId: string;
  delegatorName: string | null;
  delegateEmployeeId: string;
  delegateName: string | null;
  workflowTypeId: string | null;
  departmentId: string | null;
  reason: string | null;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowEligibleApproverDto {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  jobTitle: string | null;
  departmentName: string | null;
}

export interface WorkflowOverviewDto {
  pendingApprovalsCount: number;
  myRequestsCount: number;
  draftCount: number;
  finallyApprovedCount: number;
  rejectedCount: number;
}

export interface AiConversationSummaryDto {
  id: string;
  title: string;
  model: string | null;
  provider: string | null;
  contextModule: string | null;
  contextRecordType: string | null;
  contextRecordId: string | null;
  messageCount: number;
  lastMessagePreview: string | null;
  lastMessageRole: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AiMessageDto {
  id: string;
  role: string;
  content: string;
  model: string | null;
  provider: string | null;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  createdAt: string;
}

export interface AiToolCallDto {
  id: string;
  toolName: string;
  classification: string;
  input: Record<string, unknown>;
  output: Record<string, unknown> | null;
  authorized: boolean;
  executed: boolean;
  errorMessage: string | null;
  createdAt: string;
}

export interface AiPendingConfirmationDto {
  id: string;
  toolCallId: string;
  status: string;
  summary: string;
  toolName: string;
  expiresAt: string;
  createdAt: string;
}

export interface AiConversationDetailDto extends AiConversationSummaryDto {
  messages: AiMessageDto[];
  pendingConfirmations: AiPendingConfirmationDto[];
}

export interface AiChatResponseDto {
  conversationId: string;
  message: AiMessageDto;
  toolCalls: AiToolCallDto[];
  pendingConfirmations: AiPendingConfirmationDto[];
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  credits?: {
    used: string;
    balance: string;
  };
}

export interface AiDailyBriefingDto {
  greeting: string;
  summary: string[];
  insights: Array<{
    title: string;
    description: string;
    severity: 'info' | 'warning' | 'critical';
    source: string;
  }>;
  suggestedPrompts: string[];
}

export interface AiUsageSummaryDto {
  periodStart: string;
  periodEnd: string;
  requestCount: number;
  totalTokens: number;
  toolExecutions: number;
  estimatedCostUsd: string;
  monthlyRequestLimit: number;
  monthlyTokenLimit: number;
  requestsRemaining: number;
  tokensRemaining: number;
}

export interface AiSettingsDto {
  enabled: boolean;
  provider: string;
  model: string;
  monthlyRequestLimit: number;
  monthlyTokenLimit: number;
  requireConfirmationForWrite: boolean;
  requireConfirmationForSensitive: boolean;
  allowDestructiveActions: boolean;
  allowedTools: string[];
  retentionDays: number;
}

export interface AiAuditLogDto {
  id: string;
  eventType: string;
  toolName: string | null;
  action: string | null;
  targetRecordType: string | null;
  targetRecordId: string | null;
  authorized: boolean | null;
  confirmationStatus: string | null;
  provider: string | null;
  model: string | null;
  success: boolean;
  errorMessage: string | null;
  createdAt: string;
  actorName: string | null;
}

export interface AiKnowledgeDocumentDto {
  id: string;
  title: string;
  category: string | null;
  fileName: string;
  mimeType: string | null;
  fileSize: number | null;
  status: string;
  chunkCount: number;
  createdAt: string;
}

export type TimesheetPeriodStatus =
  | 'open'
  | 'submitted'
  | 'approved'
  | 'rejected'
  | 'locked';

export interface TimesheetSettingsDto {
  weekStartsOn: number;
  standardDailyMinutes: number;
  overtimeDailyMinutes: number;
  overtimeWeeklyMinutes: number;
  overtimeMultiplier: number;
  requireManagerApproval: boolean;
  allowManualEntries: boolean;
  timezone: string;
}

export interface TimesheetPeriodDayDto {
  workDate: string;
  workedMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  sessions: Array<{
    id: string;
    source: 'clock' | 'manual' | string;
    startAt: string;
    endAt: string | null;
    status?: string;
    breakMinutes?: number;
    note?: string | null;
  }>;
}

export interface TimesheetPeriodDetailDto {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNumber: string | null;
  departmentName: string | null;
  periodStart: string;
  periodEnd: string;
  status: TimesheetPeriodStatus;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewerName: string | null;
  reviewNote: string | null;
  employeeNote: string | null;
  totalWorkedMinutes: number;
  totalRegularMinutes: number;
  totalOvertimeMinutes: number;
  overtimePayFactor: number;
  settings: TimesheetSettingsDto;
  days: TimesheetPeriodDayDto[];
  canSubmit: boolean;
  canEdit: boolean;
}

export interface TimesheetPeriodListItemDto {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNumber: string | null;
  departmentName: string | null;
  periodStart: string;
  periodEnd: string;
  status: TimesheetPeriodStatus;
  submittedAt: string | null;
  reviewedAt: string | null;
  totalWorkedMinutes: number;
  totalRegularMinutes: number;
  totalOvertimeMinutes: number;
}

export interface TimesheetOverviewDto {
  settings: TimesheetSettingsDto;
  clockedInNow: number;
  pendingApprovals: number;
  currentPeriod: TimesheetPeriodDetailDto | null;
  periodWindow: { start: string; end: string };
  linkedEmployee: { id: string; name: string } | null;
}

export interface TimesheetEntryDto {
  id: string;
  source: 'clock' | 'manual';
  workDate: string;
  startAt: string;
  endAt: string | null;
  breakMinutes: number;
  status: string;
  note: string | null;
  workedMinutes: number;
}

export interface TimesheetReportDto {
  from: string;
  to: string;
  totals: {
    periods: number;
    workedMinutes: number;
    regularMinutes: number;
    overtimeMinutes: number;
    byStatus: Record<TimesheetPeriodStatus, number>;
  };
  rows: TimesheetPeriodListItemDto[];
}

export interface ReportMetricDto {
  key: string;
  label: string;
  value: number;
}

export interface ReportSectionDto {
  slug: string;
  title: string;
  description: string;
  href: string;
  metrics: ReportMetricDto[];
}

export interface ReportsOverviewDto {
  generatedAt: string;
  activeAddonCount: number;
  sectionCount: number;
  sections: ReportSectionDto[];
}

export interface ReportsAnalyticsDto {
  generatedAt: string;
  dateFrom: string;
  dateTo: string;
  windowLabel: string;
  availableModules: Array<{ slug: string; title: string }>;
  selectedModules: string[];
  kpis: Array<{
    key: string;
    label: string;
    value: number;
    hint?: string;
  }>;
  activityByDay: Array<{
    date: string;
    total: number;
    byModule: Record<string, number>;
  }>;
  moduleTotals: Array<{
    slug: string;
    title: string;
    href: string;
    activity: number;
    metrics: ReportMetricDto[];
  }>;
  insights: string[];
  detailRows: Array<{
    module: string;
    metric: string;
    value: number;
  }>;
}

export interface ReportsDetailColumnDto {
  key: string;
  label: string;
}

export interface ReportsDetailDto {
  module: string;
  title: string;
  description: string;
  href: string;
  dateFrom: string;
  dateTo: string;
  windowLabel: string;
  columns: ReportsDetailColumnDto[];
  statusOptions: string[];
  rows: Array<Record<string, string | number | null>>;
  total: number;
  page: number;
  pageSize: number;
  generatedAt: string;
}
