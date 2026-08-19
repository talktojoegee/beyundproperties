export type PropertyOwnershipDocumentGroup = {
  id: string;
  label: string;
  options: Array<{ value: string; label: string }>;
};

/** Supporting document types for property ownership allocation & verification. */
export const PROPERTY_OWNERSHIP_DOCUMENT_GROUPS: PropertyOwnershipDocumentGroup[] =
  [
    {
      id: 'title',
      label: 'Title documents (primary proof of ownership)',
      options: [
        {
          value: 'certificate_of_occupancy',
          label: 'Certificate of Occupancy (C of O)',
        },
        {
          value: 'right_of_occupancy',
          label: 'Right of Occupancy (R of O)',
        },
        { value: 'deed_of_assignment', label: 'Deed of Assignment' },
        { value: 'deed_of_conveyance', label: 'Deed of Conveyance' },
        { value: 'governors_consent', label: "Governor's Consent" },
        { value: 'registered_survey_plan', label: 'Registered Survey Plan' },
        {
          value: 'registered_land_certificate',
          label: 'Registered Land Certificate',
        },
      ],
    },
    {
      id: 'transfer',
      label: 'Supporting documents for transfer of ownership',
      options: [
        { value: 'sale_agreement', label: 'Sale Agreement' },
        { value: 'purchase_receipt', label: 'Purchase Receipt' },
        { value: 'stamp_duty_receipt', label: 'Stamp Duty Receipt' },
        { value: 'registration_receipt', label: 'Registration Receipt' },
        {
          value: 'capital_gains_tax_receipt',
          label: 'Capital Gains Tax Receipt',
        },
        { value: 'land_use_charge_receipt', label: 'Land Use Charge Receipt' },
        {
          value: 'tax_clearance_certificate',
          label: 'Tax Clearance Certificate',
        },
      ],
    },
    {
      id: 'verification',
      label: 'Supporting documents for ownership verification',
      options: [
        { value: 'approved_building_plan', label: 'Approved Building Plan' },
        {
          value: 'building_approval_permit',
          label: 'Building Approval Permit',
        },
        {
          value: 'development_levy_receipt',
          label: 'Development Levy Receipt',
        },
        { value: 'property_tax_receipt', label: 'Property Tax Receipt' },
        {
          value: 'utility_bills',
          label: 'Utility Bills (to verify occupancy)',
        },
        { value: 'national_id', label: 'National ID of owner' },
        { value: 'passport_photograph', label: 'Passport Photograph' },
        { value: 'means_of_identification', label: 'Means of Identification' },
        {
          value: 'cac_documents',
          label: 'Corporate Affairs Commission (CAC) documents (if owned by a company)',
        },
      ],
    },
    {
      id: 'inherited',
      label: 'Documents for inherited properties',
      options: [
        { value: 'probate', label: 'Probate' },
        {
          value: 'letter_of_administration',
          label: 'Letter of Administration',
        },
        { value: 'will', label: 'Will' },
        { value: 'vesting_assent', label: 'Vesting Assent' },
        { value: 'family_consent_letter', label: 'Family Consent Letter' },
      ],
    },
    {
      id: 'corporate',
      label: 'Documents for corporate-owned properties',
      options: [
        {
          value: 'cac_certificate_of_incorporation',
          label: 'CAC Certificate of Incorporation',
        },
        { value: 'cac_status_report', label: 'CAC Status Report' },
        {
          value: 'board_resolution',
          label: 'Board Resolution approving the transaction',
        },
        {
          value: 'power_of_attorney',
          label: 'Power of Attorney (if applicable)',
        },
        {
          value: 'authorized_signatory_id',
          label: 'Authorized Signatory Identification',
        },
      ],
    },
    {
      id: 'mortgage',
      label: 'Mortgage-related documents',
      options: [
        { value: 'mortgage_deed', label: 'Mortgage Deed' },
        { value: 'release_of_mortgage', label: 'Release of Mortgage' },
        { value: 'bank_consent', label: 'Bank Consent' },
        {
          value: 'loan_discharge_certificate',
          label: 'Loan Discharge Certificate',
        },
      ],
    },
  ];

export const PROPERTY_OWNERSHIP_DOCUMENT_OPTIONS =
  PROPERTY_OWNERSHIP_DOCUMENT_GROUPS.flatMap((group) =>
    group.options.map((option) => ({
      ...option,
      group: group.label,
    })),
  );

export function getPropertyOwnershipDocumentLabel(value: string): string {
  return (
    PROPERTY_OWNERSHIP_DOCUMENT_OPTIONS.find((item) => item.value === value)
      ?.label ?? value.replace(/_/g, ' ')
  );
}
