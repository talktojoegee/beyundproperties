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
