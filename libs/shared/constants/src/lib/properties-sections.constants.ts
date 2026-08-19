export type PropertySectionNavItem = {
  id: string;
  label: string;
  href: string;
};

export const LISTING_NAV_OPERATIONS: PropertySectionNavItem[] = [
  {
    id: 'properties-listing-create',
    label: 'Create List',
    href: '/properties/listings/new',
  },
  {
    id: 'properties-listing-manage',
    label: 'Manage List',
    href: '/properties/listing',
  },
];

export const OWNERSHIP_NAV_OPERATIONS: PropertySectionNavItem[] = [
  {
    id: 'ownership-overview',
    label: 'Overview',
    href: '/properties/ownership',
  },
  {
    id: 'ownership-owners',
    label: 'Property Owners',
    href: '/properties/owners',
  },
  {
    id: 'ownership-records',
    label: 'Ownership Records',
    href: '/properties/ownership-records',
  },
  {
    id: 'ownership-allocation',
    label: 'Property Allocation',
    href: '/properties/allocation',
  },
  {
    id: 'ownership-transfer',
    label: 'Transfer of Ownership',
    href: '/properties/ownership/transfer',
  },
  {
    id: 'ownership-co-ownership',
    label: 'Co-ownership / Joint Ownership',
    href: '/properties/ownership/co-ownership',
  },
];

export const OWNERS_NAV_TABS: PropertySectionNavItem[] = [
  {
    id: 'owners-directory',
    label: 'All Owners',
    href: '/properties/owners',
  },
];

export const RECORDS_NAV_TABS: PropertySectionNavItem[] = [
  {
    id: 'records-by-property',
    label: 'By Property',
    href: '/properties/ownership-records',
  },
  {
    id: 'records-all',
    label: 'All Allocations',
    href: '/properties/ownership-records/all',
  },
];

export const ALLOCATION_NAV_TABS: PropertySectionNavItem[] = [
  {
    id: 'allocation-new',
    label: 'New Allocation',
    href: '/properties/allocation',
  },
  {
    id: 'allocation-requests',
    label: 'All Requests',
    href: '/properties/allocation/requests',
  },
  {
    id: 'allocation-pending',
    label: 'Pending Approvals',
    href: '/properties/allocation/pending',
  },
];

export const DOCUMENTS_NAV_OPERATIONS: PropertySectionNavItem[] = [
  {
    id: 'documents-overview',
    label: 'Overview',
    href: '/properties/documents',
  },
  {
    id: 'documents-property',
    label: 'Property Documents',
    href: '/properties/documents/property',
  },
  {
    id: 'documents-title-deeds',
    label: 'Title Deeds',
    href: '/properties/documents/title-deeds',
  },
  {
    id: 'documents-survey-plans',
    label: 'Survey Plans',
    href: '/properties/documents/survey-plans',
  },
  {
    id: 'documents-leases',
    label: 'Lease Documents',
    href: '/properties/documents/leases',
  },
  {
    id: 'documents-insurance',
    label: 'Insurance Records',
    href: '/properties/documents/insurance',
  },
  {
    id: 'documents-compliance',
    label: 'Compliance Certificates',
    href: '/properties/documents/compliance',
  },
  {
    id: 'documents-expiry-alerts',
    label: 'Document Expiry Alerts',
    href: '/properties/documents/expiry-alerts',
  },
];

export const TENANCY_NAV_OPERATIONS: PropertySectionNavItem[] = [
  {
    id: 'tenancy-overview',
    label: 'Overview',
    href: '/properties/tenancy',
  },
  { id: 'tenancy-tenants', label: 'Tenants', href: '/properties/tenancy/tenants' },
  {
    id: 'tenancy-occupancy',
    label: 'Occupancy Status',
    href: '/properties/tenancy/occupancy',
  },
  {
    id: 'tenancy-leases',
    label: 'Lease Agreements',
    href: '/properties/tenancy/leases',
  },
  {
    id: 'tenancy-move',
    label: 'Move-In / Move-Out',
    href: '/properties/tenancy/move-in-out',
  },
  {
    id: 'tenancy-vacant',
    label: 'Vacant Units',
    href: '/properties/tenancy/vacant-units',
  },
  {
    id: 'tenancy-renewals',
    label: 'Renewals',
    href: '/properties/tenancy/renewals',
  },
  {
    id: 'tenancy-evictions',
    label: 'Evictions / Notices',
    href: '/properties/tenancy/evictions',
  },
];

export const REPORTS_NAV_OPERATIONS: PropertySectionNavItem[] = [
  {
    id: 'reports-overview',
    label: 'Overview',
    href: '/properties/reports',
  },
  {
    id: 'reports-performance',
    label: 'Property Performance',
    href: '/properties/reports/performance',
  },
  {
    id: 'reports-occupancy',
    label: 'Occupancy Reports',
    href: '/properties/reports/occupancy',
  },
  {
    id: 'reports-vacancy',
    label: 'Vacancy Reports',
    href: '/properties/reports/vacancy',
  },
  {
    id: 'reports-rental-income',
    label: 'Rental Income Reports',
    href: '/properties/reports/rental-income',
  },
  {
    id: 'reports-maintenance',
    label: 'Maintenance Reports',
    href: '/properties/reports/maintenance',
  },
  {
    id: 'reports-owner-statements',
    label: 'Owner Statements',
    href: '/properties/reports/owner-statements',
  },
  {
    id: 'reports-tenant-statements',
    label: 'Tenant Statements',
    href: '/properties/reports/tenant-statements',
  },
  {
    id: 'reports-asset-valuation',
    label: 'Asset Valuation',
    href: '/properties/reports/asset-valuation',
  },
];
