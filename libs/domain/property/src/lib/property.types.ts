export type PropertyType =
  | 'residential'
  | 'commercial'
  | 'mixed'
  | 'apartment'
  | 'house'
  | 'land'
  | 'warehouse'
  | 'condo';
export type PropertyStatus = string;
export type UnitStatus = 'vacant' | 'occupied' | 'maintenance';
export type LeaseStatus =
  | 'draft'
  | 'active'
  | 'expired'
  | 'terminated'
  | 'cancelled';

export type LeasePaymentType = 'rent' | 'deposit' | 'balance' | 'fee';
export type LeasePaymentMethod =
  | 'cash'
  | 'bank_transfer'
  | 'card'
  | 'cheque'
  | 'other';

export interface PropertyImageSummary {
  id: string;
  url: string;
  fileName: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface PropertySummary {
  id: string;
  propertyCode: string | null;
  slug: string;
  name: string;
  description: string | null;
  type: PropertyType | null;
  kind: string | null;
  category: string | null;
  city: string | null;
  state: string | null;
  country: string;
  listingPrice: string | null;
  rentalPrice: string | null;
  bedrooms: number | null;
  bathrooms: string | null;
  status: PropertyStatus;
  estateId: string | null;
  estateName: string | null;
  buildingCount: number;
  unitCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyDetail
  extends Omit<PropertySummary, 'buildingCount' | 'unitCount'> {
  addressLine1: string | null;
  addressLine2: string | null;
  postalCode: string | null;
  areaSqft: string | null;
  yearBuilt: number | null;
  amenities: string[];
  latitude: string | null;
  longitude: string | null;
  metadata: Record<string, unknown>;
  images: PropertyImageSummary[];
  buildings: BuildingSummary[];
  owners: PropertyOwnerSummary[];
}

export interface BuildingSummary {
  id: string;
  name: string;
  floors: number | null;
  yearBuilt: number | null;
  unitCount: number;
}

export interface BuildingInventoryItem extends BuildingSummary {
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  propertySlug: string;
}

export interface UnitSummary {
  id: string;
  buildingId: string;
  unitNumber: string;
  floor: number | null;
  bedrooms: number | null;
  bathrooms: string | null;
  sqft: number | null;
  rentAmount: string | null;
  status: UnitStatus;
}

export interface UnitLeaseSummary {
  id: string;
  status: string;
  startDate: string;
  endDate: string | null;
  rentAmount: string;
  residentId: string;
  residentName: string;
}

export interface UnitDetail extends UnitSummary {
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  propertySlug: string;
  buildingName: string;
  currentLease: UnitLeaseSummary | null;
}

export interface OwnerSummary {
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

export interface PropertyOwnerSummary extends OwnerSummary {
  ownershipPct: string;
}

export interface ResidentContactPerson {
  fullName: string;
  relationship?: string | null;
  phone: string;
  address?: string | null;
}

export interface ResidentGuarantor {
  fullName: string;
  phone: string;
  address?: string | null;
  occupation?: string | null;
}

export interface ResidentProfile {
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
  nextOfKin?: ResidentContactPerson | null;
  emergencyContact?: ResidentContactPerson | null;
  previousLandlord?: {
    fullName?: string | null;
    phone?: string | null;
    address?: string | null;
  } | null;
  guarantor?: ResidentGuarantor | null;
}

export interface ResidentSummary {
  id: string;
  portalCode: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string | null;
  phone: string | null;
  alternatePhone: string | null;
  profile: ResidentProfile;
  activeLeases: number;
  portalEnabled?: boolean;
  portalLastLoginAt?: string | null;
}

export interface LeaseFeeLineItemSummary {
  id: string;
  feeTypeOptionId: string | null;
  feeTypeSlug: string;
  label: string;
  amount: string;
  sortOrder: number;
}

export interface LeaseSummary {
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
  /** Amount paid now at signing (stored as depositAmount). */
  depositAmount: string | null;
  amountPaidNow: string | null;
  amountPaid: string;
  depositPaid: string;
  rentPaid: string;
  feesDue: string;
  feesPaid: string;
  balanceDue: string;
  feeLineItems: LeaseFeeLineItemSummary[];
  status: LeaseStatus;
  signedAt: string | null;
}

export interface TenancyFeeTypeOptionSummary {
  id: string;
  slug: string;
  label: string;
  description: string | null;
  sortOrder: number;
  isSystem: boolean;
  isActive: boolean;
  isRefundable: boolean;
}

export interface LeasePaymentSummary {
  id: string;
  leaseId: string;
  type: LeasePaymentType;
  amount: string;
  method: LeasePaymentMethod;
  reference: string | null;
  notes: string | null;
  paidAt: string;
  postedToGl: boolean;
}

export interface TenancySettingsSummary {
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

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
