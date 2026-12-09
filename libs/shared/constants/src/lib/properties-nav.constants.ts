import { ADDON_SLUGS } from './addon.constants';
import { AGENTS_NAV_OPERATIONS } from './agents.constants';
import {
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
  /** Related module shown as a sub-menu under Properties. */
  premiumAddonSlug?: string;
};

/** Properties sidebar — portfolio setup, operations, and nested modules. */
export const PROPERTIES_NAV_OPERATIONS: PropertiesNavItem[] = [
  {
    id: 'properties-listing',
    label: 'Property Listing',
    href: '/properties/listing',
    premiumAddonSlug: ADDON_SLUGS.PROPERTY_LISTINGS,
    children: LISTING_NAV_OPERATIONS,
  },
  {
    id: 'properties-portfolio',
    label: 'Properties',
    href: '/properties/manage',
    premiumAddonSlug: ADDON_SLUGS.PROPERTIES,
    children: [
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
        id: 'properties-buildings',
        label: 'Manage Buildings',
        href: '/properties/buildings',
      },
      {
        id: 'properties-units',
        label: 'Manage Units',
        href: '/properties/units',
      },
    ],
  },
  {
    id: 'properties-estates',
    label: 'Estates / Communities',
    href: '/properties/estates',
    premiumAddonSlug: ADDON_SLUGS.ESTATES,
  },
  {
    id: 'properties-ownership',
    label: 'Ownership & Allocation',
    href: '/properties/ownership',
    premiumAddonSlug: ADDON_SLUGS.OWNERSHIP,
    children: OWNERSHIP_NAV_OPERATIONS,
  },
  {
    id: 'properties-tenancy',
    label: 'Tenancy & Occupancy',
    href: '/properties/tenancy',
    premiumAddonSlug: ADDON_SLUGS.TENANCY,
    children: TENANCY_NAV_OPERATIONS,
  },
  {
    id: 'properties-reports',
    label: 'Reports & Analytics',
    href: '/properties/reports',
    premiumAddonSlug: ADDON_SLUGS.PROPERTY_REPORTS,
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
    id: 'properties-settings',
    label: 'Property Settings',
    href: '/properties/settings',
    premiumAddonSlug: ADDON_SLUGS.PROPERTY_SETTINGS,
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
