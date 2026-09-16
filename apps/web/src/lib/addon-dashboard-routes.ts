/** Addons with dedicated dashboard routes (not the generic placeholder). */
const DEDICATED_ADDON_DASHBOARD_PATHS: Record<string, string> = {
  properties: '/dashboard/properties/listing',
  marketplace: '/dashboard/marketplace',
  billing: '/dashboard/billing',
  settings: '/dashboard/settings',
  crm: '/dashboard/crm',
  accounting: '/dashboard/accounting',
  hr: '/dashboard/hr',
  leave: '/dashboard/leave',
  timesheet: '/dashboard/timesheet',
  media: '/dashboard/media',
  payroll: '/dashboard/payroll',
  projects: '/dashboard/projects',
  calendar: '/dashboard/calendar',
  chat: '/dashboard/chat',
  memo: '/dashboard/memo',
  agents: '/dashboard/agents',
  tenancy: '/dashboard/properties/tenancy',
  ownership: '/dashboard/properties/ownership',
  workflow: '/dashboard/workflow',
  'ai-assistant': '/dashboard/ai-assistant',
  'bulk-sms': '/dashboard/bulk-sms',
  logistics: '/dashboard/logistics',
  'content-creator': '/dashboard/content-creator',
  reports: '/dashboard/reports',
};

export function getDedicatedAddonDashboardPath(slug: string): string | null {
  return DEDICATED_ADDON_DASHBOARD_PATHS[slug] ?? null;
}

export function getAddonDashboardHref(slug: string): string {
  return getDedicatedAddonDashboardPath(slug) ?? `/dashboard/${slug}`;
}
