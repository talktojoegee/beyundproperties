export const PROPERTY_TYPE_OPTIONS = [
  { value: 'apartment', label: 'Apartment' },
  { value: 'house', label: 'House' },
  { value: 'land', label: 'Land' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'warehouse', label: 'Warehouse' },
  { value: 'condo', label: 'Condo' },
  { value: 'residential', label: 'Residential' },
  { value: 'mixed', label: 'Mixed Use' },
] as const;

export const PROPERTY_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'archived', label: 'Archived' },
] as const;

/** Seeded lifecycle statuses — cannot be edited or deleted. */
export const PROTECTED_PROPERTY_STATUS_SLUGS = [
  'active',
  'sold',
  'rented',
  'closed',
  'archived',
] as const;

export type ProtectedPropertyStatusSlug =
  (typeof PROTECTED_PROPERTY_STATUS_SLUGS)[number];

export function isProtectedPropertyStatus(slug: string): boolean {
  return (PROTECTED_PROPERTY_STATUS_SLUGS as readonly string[]).includes(slug);
}

export const PROPERTY_LISTING_STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft', color: 'gray' },
  { value: 'published', label: 'Published', color: 'green' },
  { value: 'unpublished', label: 'Unpublished', color: 'amber' },
  { value: 'expired', label: 'Expired', color: 'red' },
  { value: 'archived', label: 'Archived', color: 'gray' },
  { value: 'sold', label: 'Sold', color: 'blue' },
  { value: 'rented', label: 'Rented', color: 'violet' },
] as const;

export const PROPERTY_LISTING_TYPE_OPTIONS = [
  { value: 'sale', label: 'For Sale' },
  { value: 'rent', label: 'For Rent' },
  { value: 'lease', label: 'For Lease' },
] as const;

export const PROPERTY_COUNTRY_OPTIONS = [
  { value: 'NG', label: 'Nigeria' },
  { value: 'US', label: 'United States' },
  { value: 'CA', label: 'Canada' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'AU', label: 'Australia' },
] as const;

export const PROPERTY_AMENITY_GROUPS = [
  {
    title: 'Interior Features',
    items: [
      'Air Conditioning',
      'Walk-in Closet',
      'Fitted Kitchen',
      'Kitchen Cabinets',
      'Dishwasher',
      'Microwave',
      'POP Ceiling',
      'Tiled Floors',
      'Laundry Room',
      'Washing Machine',
    ],
  },
  {
    title: 'Technology & Utilities',
    items: [
      'Wi-Fi / Internet',
      'Cable TV / DSTV Wiring',
      'Fiber Optic Internet',
      'Smart Locks / Smart Security',
      'Constant Electricity',
      'Backup Generator',
      'Solar Power',
      'Inverter System',
      'Borehole / Well Water',
      'Water Treatment System',
    ],
  },
  {
    title: 'Security & Access',
    items: [
      '24/7 Security / Guard',
      'CCTV Surveillance',
      'Gated Estate / Controlled Access',
      'Intercom System',
      'Fire Alarm / Fire Extinguisher',
      'Electric Fence',
    ],
  },
  {
    title: 'Parking & Access',
    items: [
      'Dedicated Parking Space',
      'Visitor Parking',
      'Garage',
      'Carport',
      'Good Road Access / Tarred Road',
    ],
  },
] as const;

export const MAX_PROPERTY_IMAGES = 10;
export const MAX_PROPERTY_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

/** High-level property kinds (Residential, Commercial, etc.). */
export const PROPERTY_KIND_OPTIONS = [
  {
    value: 'residential',
    label: 'Residential',
    description: 'Houses, apartments, and other dwellings',
  },
  {
    value: 'commercial',
    label: 'Commercial',
    description: 'Offices, retail, and business premises',
  },
  {
    value: 'land',
    label: 'Land',
    description: 'Vacant plots and development sites',
  },
  {
    value: 'mixed_use',
    label: 'Mixed-use',
    description: 'Combined residential and commercial use',
  },
] as const;

/** Property categories within a kind (Apartment, Duplex, etc.). */
export const PROPERTY_CATEGORY_OPTIONS = [
  { value: 'apartment', label: 'Apartment' },
  { value: 'duplex', label: 'Duplex' },
  { value: 'office', label: 'Office' },
  { value: 'shop', label: 'Shop' },
  { value: 'warehouse', label: 'Warehouse' },
  { value: 'house', label: 'House' },
  { value: 'bungalow', label: 'Bungalow' },
  { value: 'penthouse', label: 'Penthouse' },
  { value: 'studio', label: 'Studio' },
  { value: 'townhouse', label: 'Townhouse' },
] as const;
