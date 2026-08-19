import {
  PROPERTY_OWNERSHIP_DOCUMENT_OPTIONS,
  getPropertyOwnershipDocumentLabel,
} from './property-ownership-documents.constants';

export const CRM_MEANS_OF_IDENTIFICATION = [
  { value: 'national_id', label: 'National ID Card' },
  { value: 'drivers_license', label: "Driver's License" },
  { value: 'international_passport', label: 'International Passport' },
  { value: 'voters_card', label: "Voter's Card" },
  { value: 'nin_slip', label: 'NIN Slip' },
  { value: 'cac_certificate', label: 'CAC Certificate (company)' },
  { value: 'other', label: 'Other' },
] as const;

export const CRM_CONTACT_KYC_DOCUMENT_ACCEPT =
  '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg';

export const CRM_CONTACT_PROFILE_PHOTO_ACCEPT =
  '.png,.jpg,.jpeg,image/png,image/jpeg';

export const CRM_CONTACT_KYC_DOCUMENT_OPTIONS = [
  { value: 'proof_of_id', label: 'Proof of ID', group: 'KYC' },
  ...PROPERTY_OWNERSHIP_DOCUMENT_OPTIONS.map((item) => ({
    value: item.value,
    label: item.label,
    group: item.group,
  })),
];

export function getCrmContactDocumentLabel(value: string): string {
  const kyc = CRM_CONTACT_KYC_DOCUMENT_OPTIONS.find((item) => item.value === value);
  if (kyc) {
    return kyc.group ? `${kyc.group} — ${kyc.label}` : kyc.label;
  }
  return getPropertyOwnershipDocumentLabel(value);
}

export const CRM_CONTACT_IMPORT_COLUMNS = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'company',
  'type',
  'notes',
] as const;

export const CRM_CONTACT_IMPORT_EXAMPLE = [
  'Ada',
  'Okonkwo',
  'ada@example.com',
  '+2348012345678',
  'Acme Ltd',
  'client',
  'Imported from spreadsheet',
];

export const PROPERTY_IMPORT_COLUMNS = [
  'propertyCode',
  'name',
  'description',
  'type',
  'kind',
  'category',
  'addressLine1',
  'city',
  'state',
  'postalCode',
  'country',
  'listingPrice',
  'rentalPrice',
  'bedrooms',
  'bathrooms',
  'status',
] as const;

export const PROPERTY_IMPORT_EXAMPLE = [
  'PROP-001',
  '3 Bedroom Apartment',
  'Luxury apartment in central district',
  'residential',
  'apartment',
  'luxury',
  '12 Admiralty Way',
  'Lagos',
  'Lagos',
  '101001',
  'NG',
  '45000000',
  '250000',
  '3',
  '2',
  'active',
];
