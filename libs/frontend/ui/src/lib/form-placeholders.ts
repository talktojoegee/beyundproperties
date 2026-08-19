/** Example placeholders keyed by field name / id (from register or controlled inputs). */
const FIELD_PLACEHOLDERS: Record<string, string> = {
  // Auth
  email: 'you@company.com',
  password: 'At least 8 characters',
  firstName: 'Jane',
  lastName: 'Doe',
  tenantName: 'Acme Property Group',
  tenantSlug: 'acme-properties',

  // Organization settings
  tagline: 'Your trusted property partner',
  primaryColor: '#6366f1',
  legalName: 'Acme Property Group Ltd',
  supportEmail: 'support@yourcompany.com',
  supportPhone: '+234 800 000 0000',
  websiteUrl: 'https://yourcompany.com',
  address: '123 Business Street, Lagos, Nigeria',
  timezone: 'Africa/Lagos',
  metaTitle: 'Best properties in Lagos | Your Brand',
  metaDescription: 'Browse listings, schedule viewings, and more.',
  keywords: 'property, real estate, rentals',

  // Property
  propertyCode: 'Auto-generated',
  title: 'e.g. 3-bed apartment inquiry — Victoria Island',
  addressLine1: 'e.g., Plot 123, Banana Island Road',
  city: 'e.g., Lagos',
  state: 'e.g., Lagos',
  postalCode: '101233',
  country: 'Select country',
  listingPrice: 'e.g., 50000000',
  rentalPrice: 'e.g., 500000',
  bedrooms: '3',
  bathrooms: '2',
  areaSqft: 'e.g., 2500',
  yearBuilt: '2020',
  description:
    'Describe the property — features, condition, neighborhood highlights…',

  // Property status
  label: 'e.g. Under offer',
  sortOrder: '0',
  color: 'Select color',

  // CRM — lead
  phone: '+234 800 000 0000',
  company: 'Acme Properties Ltd',
  value: '5000000',
  notes: 'Add context, follow-up dates, or budget details…',

  // CRM — invoice & payment
  amount: '250000',
  taxAmount: '0',
  reference: 'TXN-2026-00482',
  dueDate: 'Select due date',
  invoiceNumber: 'Auto-generated',

  // CRM — activity
  subject: 'e.g. Follow-up call scheduled',
  body: 'What was discussed and next steps…',

  // HR — employee
  employeeNumber: 'e.g. EMP-001',
  jobTitle: 'e.g. Junior Technician',
  nationality: 'e.g. Singapore',
  educationLevel: 'e.g. Higher education',
  degree: 'e.g. Electrical engineering',
  addressLine2: 'e.g. Apartment 4B',
  baseSalary: 'e.g. 250000',
  salaryCurrency: 'e.g. NGN',
  currentPassword: 'Enter your current password',
  newPassword: 'At least 8 characters with upper, lower, and number',
  confirmPassword: 'Re-enter your new password',
  taxNumber: 'e.g. 84739234',
  taxOffice: 'e.g. State Internal Revenue Service',
};

/** Placeholders keyed by normalized label text (for controlled inputs without name). */
const LABEL_PLACEHOLDERS: Record<string, string> = {
  'organization name': 'Your organization name',
  'legal name': 'Acme Property Group Ltd',
  'support email': 'support@yourcompany.com',
  'support phone': '+234 800 000 0000',
  'website url': 'https://yourcompany.com',
  'business address': '123 Business Street, Lagos, Nigeria',
  timezone: 'Africa/Lagos',
  'primary color (hex)': '#6366f1',
  'meta title': 'Best properties in Lagos | Your Brand',
  'meta description': 'Brief summary for search results',
  keywords: 'property, real estate, rentals',
  'property code': 'Auto-generated',
  title: 'e.g., Luxury 3-Bedroom Apartment in Ikoyi',
  'lead title': 'e.g. 3-bed apartment inquiry — Victoria Island',
  address: 'e.g., Plot 123, Banana Island Road',
  city: 'e.g., Lagos',
  state: 'e.g., Lagos',
  'zip code': '101233',
  'listing price (₦)': 'e.g., 50000000',
  'rental price (₦/month)': 'e.g., 500000',
  bedrooms: '3',
  bathrooms: '2',
  'area (sqft)': 'e.g., 2500',
  'year built': '2020',
  'sort order': '0',
  'deal value (₦)': '5000000',
  'invoice title': 'e.g. Agency fee — Lekki Phase 1 viewing',
  'subtotal (₦)': '250000',
  tax: '0',
  'amount (₦)': '250000',
};

const SELECT_PLACEHOLDERS: Record<string, string> = {
  type: 'Select property type',
  contactType: 'Select contact type',
  status: 'Select status',
  country: 'Select country',
  pipelineStageId: 'Select starting stage',
  source: 'How did they find you?',
  propertyId: 'Attach a listing to this lead',
  leadId: 'Link to a lead',
  contactId: 'Link to a contact',
  invoiceId: 'Select an invoice',
  method: 'Select payment method',
  provider: 'Select payment provider',
  gender: 'Select gender',
  employmentType: 'Select employment type',
  taxStatus: 'Select tax status',
  departmentId: 'Select department',
  payFrequency: 'Select pay frequency',
};

function normalizeLabel(label: string): string {
  return label
    .replace(/\s*\*+\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function placeholderFromLabel(label: string, type?: string): string {
  const normalized = normalizeLabel(label);
  if (LABEL_PLACEHOLDERS[normalized]) {
    return LABEL_PLACEHOLDERS[normalized];
  }

  const cleaned = label
    .replace(/\s*\*+\s*$/g, '')
    .replace(/\([^)]*\)/g, '')
    .trim();
  if (type === 'number') {
    return `e.g. ${cleaned.toLowerCase()}`;
  }
  return `Enter ${cleaned.charAt(0).toLowerCase()}${cleaned.slice(1)}`;
}

export function resolveFieldPlaceholder(options: {
  placeholder?: string;
  label?: string;
  name?: string;
  id?: string;
  type?: string;
  readOnly?: boolean;
  disabled?: boolean;
}): string | undefined {
  if (options.placeholder) {
    return options.placeholder;
  }

  if (options.type === 'color') {
    return undefined;
  }

  if (options.type === 'date') {
    return 'Select date';
  }

  const fieldKey = options.name ?? options.id;
  if (fieldKey && FIELD_PLACEHOLDERS[fieldKey]) {
    return FIELD_PLACEHOLDERS[fieldKey];
  }

  if (options.label) {
    return placeholderFromLabel(options.label, options.type);
  }

  return undefined;
}

export function resolveSelectPlaceholder(options: {
  placeholder?: string;
  name?: string;
  id?: string;
  label?: string;
}): string {
  if (options.placeholder) {
    return options.placeholder;
  }

  const fieldKey = options.name ?? options.id;
  if (fieldKey && SELECT_PLACEHOLDERS[fieldKey]) {
    return SELECT_PLACEHOLDERS[fieldKey];
  }

  if (options.label) {
    return `Select ${normalizeLabel(options.label)}`;
  }

  return 'Select an option';
}
