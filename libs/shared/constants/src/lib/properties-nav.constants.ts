import { ADDON_SLUGS } from './addon.constants';
import { AGENTS_NAV_OPERATIONS } from './agents.constants';
import { INSPECTION_NAV_OPERATIONS } from './inspection.constants';
import {
  DOCUMENTS_NAV_OPERATIONS,
  LISTING_NAV_OPERATIONS,
  OWNERSHIP_NAV_OPERATIONS,
  PropertySectionNavItem,
  REPORTS_NAV_OPERATIONS,
  TENANCY_NAV_OPERATIONS,
} from './properties-sections.constants';

export type PropertiesNavItem = {
  id: string;
  label: string;
  href: string;
  children?: PropertiesNavItem[];
  /** Paid add-on shown under Properties (requires separate subscription). */
  premiumAddonSlug?: string;
};

/** Properties sidebar — portfolio setup, operations, and nested premium add-ons. */
export const PROPERTIES_NAV_OPERATIONS: PropertiesNavItem[] = [
  {
    id: 'properties-listing',
    label: 'Property Listing',
    href: '/properties/listing',
    children: LISTING_NAV_OPERATIONS,
  },
  {
    id: 'properties-manage',
    label: 'Manage Properties',
    href: '/properties/manage',
  },
  {
    id: 'properties-new',
    label: 'Add New Property',
    href: '/properties/new',
  },
  {
    id: 'properties-estates',
    label: 'Estates / Communities',
    href: '/properties/estates',
  },
  {
    id: 'properties-ownership',
    label: 'Ownership & Allocation',
    href: '/properties/ownership',
    children: OWNERSHIP_NAV_OPERATIONS,
  },
  {
    id: 'properties-documents',
    label: 'Documents & Compliance',
    href: '/properties/documents',
    children: DOCUMENTS_NAV_OPERATIONS,
  },
  {
    id: 'properties-tenancy',
    label: 'Tenancy & Occupancy',
    href: '/properties/tenancy',
    children: TENANCY_NAV_OPERATIONS,
  },
  {
    id: 'properties-reports',
    label: 'Reports & Analytics',
    href: '/properties/reports',
    children: REPORTS_NAV_OPERATIONS,
  },
  {
    id: 'properties-agents',
    label: 'Agents',
    href: '/agents',
    premiumAddonSlug: ADDON_SLUGS.AGENTS,
    children: AGENTS_NAV_OPERATIONS,
  },
  {
    id: 'properties-inspections',
    label: 'Inspections',
    href: '/inspection',
    premiumAddonSlug: ADDON_SLUGS.INSPECTION,
    children: INSPECTION_NAV_OPERATIONS,
  },
  {
    id: 'properties-settings',
    label: 'Property Settings',
    href: '/properties/settings',
  },
];

export function flattenPropertiesNav(
  items: PropertiesNavItem[] = PROPERTIES_NAV_OPERATIONS,
): PropertiesNavItem[] {
  return items.flatMap((item) =>
    item.children?.length
      ? [{ id: item.id, label: item.label, href: item.href }, ...item.children]
      : [item],
  );
}

export type { PropertySectionNavItem };
