/** Addons with dedicated dashboard routes (not the generic placeholder). */
const DEDICATED_ADDON_DASHBOARD_PATHS: Record<string, string> = {
  properties: '/dashboard/properties',
  marketplace: '/dashboard/marketplace',
  billing: '/dashboard/billing',
  settings: '/dashboard/settings',
  crm: '/dashboard/crm',
  accounting: '/dashboard/accounting',
  hr: '/dashboard/hr',
  leave: '/dashboard/leave',
  media: '/dashboard/media',
  payroll: '/dashboard/payroll',
};

export function getDedicatedAddonDashboardPath(slug: string): string | null {
  return DEDICATED_ADDON_DASHBOARD_PATHS[slug] ?? null;
}

export function getAddonDashboardHref(slug: string): string {
  return getDedicatedAddonDashboardPath(slug) ?? `/dashboard/${slug}`;
}
