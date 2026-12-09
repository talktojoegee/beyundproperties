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

export interface WallpaperPreferenceDto {
  source: 'none' | 'preset' | 'custom';
  presetId?: string | null;
  customUrl?: string | null;
}

export interface UiPreferencesDto {
  wallpaper: WallpaperPreferenceDto;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  emailVerified: boolean;
  uiPreferences?: UiPreferencesDto;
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

export interface UnitLeaseSummaryDto {
  id: string;
  status: string;
  startDate: string;
  endDate: string | null;
  rentAmount: string;
  residentId: string;
  residentName: string;
}

export interface UnitDetailDto extends UnitSummaryDto {
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  propertySlug: string;
  buildingName: string;
  currentLease: UnitLeaseSummaryDto | null;
}

export interface BuildingInventoryItemDto {
  id: string;
  name: string;
  floors: number | null;
  yearBuilt: number | null;
  unitCount: number;
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  propertySlug: string;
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
  portalCode: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string | null;
  phone: string | null;
  alternatePhone: string | null;
  profile: ResidentProfileDto;
  activeLeases: number;
  portalEnabled?: boolean;
  portalLastLoginAt?: string | null;
}

export interface ResidentContactPersonDto {
  fullName: string;
  relationship?: string | null;
  phone: string;
  address?: string | null;
}

export interface ResidentProfileDto {
  photoUrl?: string | null;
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
  propertyId: string;
  propertySlug: string;
  propertyName: string;
  buildingId: string;
  buildingName: string;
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

export interface TenancyOverviewActivityDto {
  id: string;
  at: string;
  kind: 'activated' | 'draft' | 'terminated' | 'renewal';
  title: string;
  detail: string;
}

export interface TenancyOverviewDto {
  tenantCount: number;
  tenantsWithLeases: number;
  totalUnits: number;
  occupiedUnits: number;
  pendingMoveIns: number;
  vacantEstimate: number;
  renewalsDue: number;
  monthlyRent: number;
  occupancyRate: number | null;
  statusCounts: Array<{ status: LeaseStatusDto; count: number }>;
  occupancyBreakdown: Array<{ name: string; count: number; fill: string }>;
  activityTrend: Array<{ date: string; label: string; count: number }>;
  recentActivities: TenancyOverviewActivityDto[];
  upcomingRenewals: LeaseDto[];
}

export interface WorkspaceOverviewAddonsDto {
  properties: boolean;
  crm: boolean;
  hr: boolean;
  leave: boolean;
  accounting: boolean;
  projects: boolean;
  payroll: boolean;
  agents: boolean;
}

export interface WorkspaceOverviewDto {
  addons: WorkspaceOverviewAddonsDto;
  properties: PropertyStatusStatsDto | null;
  listings: PropertyListingStatsDto | null;
  ownership: PropertyOwnershipOverviewDto | null;
  crm: CrmStatsDto | null;
  invoices: CrmInvoiceStatsDto | null;
  hr: HrOverviewDto | null;
  leave: LeaveOverviewDto | null;
  accounting: AccountingOverviewDto | null;
  pendingPostings: AccountingPendingPostingsSummaryDto | null;
  projects: ProjectsOverviewDto | null;
  payroll: PayrollOverviewDto | null;
  agents: PropertyAgentOverviewDto | null;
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

export type LeaseRenewalRequestStatusDto =
  | 'pending'
  | 'approved'
  | 'declined'
  | 'cancelled';

export interface LeaseRenewalRequestDto {
  id: string;
  leaseId: string;
  residentId: string;
  residentName: string;
  unitNumber: string;
  propertyName: string;
  requestedTermMonths: number;
  message: string | null;
  status: LeaseRenewalRequestStatusDto;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  currentEndDate: string | null;
}

export interface TenantPortalWorkspaceDto {
  slug: string;
  name: string;
  logoUrl: string | null;
  supportEmail: string | null;
  supportPhone: string | null;
}

export interface TenantPortalResidentDto {
  id: string;
  portalCode: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string | null;
  phone: string | null;
  alternatePhone: string | null;
  profile: ResidentProfileDto;
}

export type TenantPortalCalendarKindDto =
  | 'invoice'
  | 'payment'
  | 'maintenance'
  | 'rent_due'
  | 'login'
  | 'logout'
  | 'lease'
  | 'notice'
  | 'document'
  | 'password';

export interface TenantPortalCalendarEventDto {
  id: string;
  kind: TenantPortalCalendarKindDto;
  occurredAt: string;
  title: string;
  detail: string;
}

export interface TenantPortalLeaseDto {
  id: string;
  status: LeaseStatusDto;
  startDate: string;
  endDate: string | null;
  rentAmount: string;
  amountPaid: string;
  balanceDue: string;
  rentPaid: string;
  daysRemaining: number | null;
  unitNumber: string;
  floor: number | null;
  bedrooms: number | null;
  bathrooms: string | null;
  areaSqft: string | null;
  yearBuilt: number | null;
  buildingName: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string | null;
  propertyImageUrl: string | null;
  description: string | null;
  features: string[];
  kind: string | null;
  category: string | null;
  amenities: string[];
  images: TenantPortalPropertyImageDto[];
}

export interface TenantPortalPropertyImageDto {
  id: string;
  url: string;
  fileName: string;
}

export interface TenantPortalDocumentDto {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
}

export interface TenantPortalDocumentFileDto {
  fileName: string;
  mimeType: string;
  file: string;
}

export interface TenantPortalDocumentSummaryDto {
  count: number;
  pdfCount: number;
  imageCount: number;
  latestCreatedAt: string | null;
}

export interface TenantPortalDocumentPageDto
  extends TenantPortalPage<TenantPortalDocumentDto> {
  summary: TenantPortalDocumentSummaryDto;
}

export type TenantPortalInvoiceStatusDto = 'paid' | 'partial' | 'due';

export interface TenantPortalInvoiceDto {
  id: string;
  number: string;
  title: string;
  description: string;
  amount: string;
  amountPaid: string;
  balanceDue: string;
  status: TenantPortalInvoiceStatusDto;
  issuedAt: string;
}

export interface TenantPortalInvoiceLineDto {
  description: string;
  quantity: string;
  unitAmount: string;
  amount: string;
}

export interface TenantPortalInvoicePartyDto {
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
}

export interface TenantPortalInvoicePaymentDto {
  reference: string | null;
  method: string;
  amount: string;
  paidAt: string;
}

export interface TenantPortalInvoiceDetailDto {
  invoice: TenantPortalInvoiceDto;
  lines: TenantPortalInvoiceLineDto[];
  from: TenantPortalInvoicePartyDto;
  billTo: TenantPortalInvoicePartyDto;
  propertyName: string;
  unitNumber: string;
  payments: TenantPortalInvoicePaymentDto[];
  onlinePayment: boolean;
}

export interface TenantPortalInvoicePayDto {
  accessCode: string;
  reference: string;
  publicKey: string;
  email: string;
  amount: string;
}

export type TenantPortalMaintenanceStatusDto =
  | 'open'
  | 'in_progress'
  | 'in_review'
  | 'resolved'
  | 'closed';

export type TenantPortalMaintenancePriorityDto = 'low' | 'normal' | 'urgent';

export interface TenantPortalPage<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface TenantPortalPaymentSummaryDto {
  count: number;
  totalAmount: string;
  balanceDue: string;
  latestPaidAt: string | null;
  rentCount: number;
  depositCount: number;
}

export interface TenantPortalPaymentPageDto
  extends TenantPortalPage<LeasePaymentDto> {
  summary: TenantPortalPaymentSummaryDto;
}

export interface TenantPortalInvoiceSummaryDto {
  count: number;
  billed: string;
  paid: string;
  balance: string;
}

export interface TenantPortalInvoicePageDto
  extends TenantPortalPage<TenantPortalInvoiceDto> {
  summary: TenantPortalInvoiceSummaryDto;
}

export interface TenantPortalMaintenanceSummaryDto {
  total: number;
  open: number;
  inProgress: number;
  inReview: number;
  resolved: number;
}

export interface TenantPortalMaintenancePageDto
  extends TenantPortalPage<TenantPortalMaintenanceDto> {
  summary: TenantPortalMaintenanceSummaryDto;
}

export interface TenantPortalRenewalSummaryDto {
  total: number;
  pending: number;
  approved: number;
  declined: number;
}

export interface TenantPortalRenewalPageDto
  extends TenantPortalPage<LeaseRenewalRequestDto> {
  summary: TenantPortalRenewalSummaryDto;
}

export interface TenantPortalMaintenanceDto {
  id: string;
  residentId: string;
  residentName: string;
  place: string;
  title: string;
  category: string;
  description: string;
  priority: TenantPortalMaintenancePriorityDto;
  status: TenantPortalMaintenanceStatusDto;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceScheduleDto {
  id: string;
  residentId: string;
  residentName: string;
  place: string;
  title: string;
  category: string;
  description: string;
  priority: TenantPortalMaintenancePriorityDto;
  frequency: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  nextDueOn: string;
  active: boolean;
}

export interface MaintenanceMessageDto {
  id: string;
  author: 'resident' | 'staff';
  authorName: string;
  body: string;
  createdAt: string;
}

export interface TenantPortalMaintenanceDetailDto {
  request: TenantPortalMaintenanceDto;
  messages: MaintenanceMessageDto[];
}

export interface TenantPortalHomeDto {
  workspace: TenantPortalWorkspaceDto;
  resident: TenantPortalResidentDto;
  lease: TenantPortalLeaseDto | null;
  pendingRenewal: LeaseRenewalRequestDto | null;
  noticePeriodDays: number;
  renewalReminderDays: number;
}

export interface TenantPortalAuthDto {
  accessToken: string;
  expiresIn: number;
  workspace: TenantPortalWorkspaceDto;
  resident: TenantPortalResidentDto;
}

export interface ResidentPortalInviteDto {
  portalEnabled: boolean;
  portalCode: string;
  lastLoginAt: string | null;
  temporaryPassword?: string;
  loginPath: string;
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
    amenities: string[];
    images: PropertyImageDto[];
  };
}

export interface PublicPropertyListingDto extends PropertyListingDetailDto {
  tenantName: string | null;
}

export interface PublicPropertyListingCardDto {
  id: string;
  slug: string;
  title: string;
  headline: string | null;
  listingType: PropertyListingType;
  price: string | null;
  rentalPrice: string | null;
  currency: string;
  isFeatured: boolean;
  city: string | null;
  state: string | null;
  bedrooms: number | null;
  primaryImageUrl: string | null;
  tenantName: string | null;
  publishedAt: string | null;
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

export interface CrmInvoiceLineItemDto {
  id: string;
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

export interface CrmInvoiceOverviewDto {
  stats: CrmInvoiceStatsDto;
  invoicesByStatus: CrmInvoiceStatusBreakdownDto[];
  revenueTrend: CrmInvoiceRevenueTrendDto[];
  recentTransactions: CrmInvoiceTransactionDto[];
  topCustomers: CrmInvoiceTopCustomerDto[];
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

export interface PropertyAgentsStatsDto {
  agents: {
    total: number;
    active: number;
    inactive: number;
    suspended: number;
  };
  assignments: {
    total: number;
    active: number;
    completed: number;
    cancelled: number;
  };
  commissions: {
    total: number;
    accrued: number;
    approved: number;
    paid: number;
    pendingAmount: string;
    paidYtdAmount: string;
  };
  payouts: {
    total: number;
    draft: number;
    paid: number;
    draftAmount: string;
    paidAmount: string;
  };
}

export interface PropertyAgentCommissionMonthDto {
  key: string;
  label: string;
  amount: string;
}

export interface PropertyAgentDealProgressDto {
  id: string;
  agentId: string;
  agentName: string;
  title: string;
  subtitle: string | null;
  amount: string | null;
  currency: string;
  role: string;
  stagesCompleted: number;
  stagesTotal: number;
  gapStageIndex: number | null;
}

export interface PropertyAgentScheduleItemDto {
  id: string;
  timeLabel: string;
  title: string;
  subtitle: string | null;
  kind: 'visit' | 'activity';
  tone: 'showing' | 'photos' | 'inspection' | 'call' | 'other';
}

export interface PropertyAgentSpotlightDto {
  agentId: string;
  agentName: string;
  jobTitle: string | null;
  matchPercent: number;
  summary: string;
  activeAssignments: number;
  email: string | null;
  phone: string | null;
}

export interface PropertyAgentFollowUpItemDto {
  id: string;
  title: string;
  subtitle: string | null;
  dueAt: string | null;
  overdue: boolean;
  kind: 'commission' | 'activity';
  completed: boolean;
}

export interface PropertyAgentFeaturedListingDto {
  id: string;
  slug: string;
  title: string;
  propertyName: string;
  city: string | null;
  price: string | null;
  rentalPrice: string | null;
  currency: string;
  bedrooms: number | null;
  viewCount: number;
  inquiryCount: number;
  primaryImageUrl: string | null;
  listingType: string;
}

export interface PropertyAgentCommissionSummaryDto {
  agentId: string;
  agentName: string;
  earned: string;
  paid: string;
  pending: string;
  payoutsPaid: string;
}

export interface PropertyAgentCommissionAnalyticsDto {
  monthlyPaidTrend: PropertyAgentCommissionMonthDto[];
  monthlyEarnedTrend: PropertyAgentCommissionMonthDto[];
  commissionSummaryByAgent: PropertyAgentCommissionSummaryDto[];
}

export interface PropertyAgentOverviewDto {
  activeAgents: number;
  activeAssignments: number;
  accruedCommissions: { count: number; total: string };
  approvedCommissions: { count: number; total: string };
  paidThisMonth: { count: number; total: string };
  paidYtd: { total: string };
  commissionGoal: string;
  /** @deprecated Loaded from GET /agents/overview/commission-analytics */
  monthlyPaidTrend: PropertyAgentCommissionMonthDto[];
  /** @deprecated Loaded from GET /agents/overview/commission-analytics */
  monthlyEarnedTrend: PropertyAgentCommissionMonthDto[];
  /** @deprecated Loaded from GET /agents/overview/commission-analytics */
  commissionSummaryByAgent: PropertyAgentCommissionSummaryDto[];
  spotlight: PropertyAgentSpotlightDto | null;
  dealsInProgress: PropertyAgentDealProgressDto[];
  scheduleToday: PropertyAgentScheduleItemDto[];
  followUps: PropertyAgentFollowUpItemDto[];
  featuredListing: PropertyAgentFeaturedListingDto | null;
  recentCommissions: PropertyAgentCommissionDto[];
  recentPayouts: PropertyAgentPayoutDto[];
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

export interface AiGeneratedPropertyDescriptionDto {
  description: string;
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
