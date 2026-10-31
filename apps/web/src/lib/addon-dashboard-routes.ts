/** Addons with dedicated dashboard routes (not the generic placeholder). */
const DEDICATED_ADDON_DASHBOARD_PATHS: Record<string, string> = {
  properties: '/dashboard/properties/listing',
  settings: '/dashboard/settings',
  crm: '/dashboard/crm',
  accounting: '/dashboard/accounting',
  hr: '/dashboard/hr',
  leave: '/dashboard/leave',
  media: '/dashboard/media',
  payroll: '/dashboard/payroll',
  projects: '/dashboard/projects',
  calendar: '/dashboard/calendar',
  chat: '/dashboard/chat',
  agents: '/dashboard/agents',
  tenancy: '/dashboard/properties/tenancy',
  ownership: '/dashboard/properties/ownership',
  'ai-assistant': '/dashboard/ai-assistant',
  'bulk-sms': '/dashboard/bulk-sms',
  reports: '/dashboard/reports',
};

export function getDedicatedAddonDashboardPath(slug: string): string | null {
  return DEDICATED_ADDON_DASHBOARD_PATHS[slug] ?? null;
}

export function getAddonDashboardHref(slug: string): string {
  return getDedicatedAddonDashboardPath(slug) ?? `/dashboard/${slug}`;
}
