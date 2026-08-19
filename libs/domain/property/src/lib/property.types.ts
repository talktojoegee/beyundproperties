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
export type LeaseStatus = 'draft' | 'active' | 'expired' | 'terminated';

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

export interface ResidentSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  activeLeases: number;
}

export interface LeaseSummary {
  id: string;
  unitId: string;
  residentId: string;
  unitNumber: string;
  residentName: string;
  startDate: string;
  endDate: string | null;
  rentAmount: string;
  depositAmount: string | null;
  status: LeaseStatus;
  signedAt: string | null;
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
