import { NavigationItem } from '@saas/backend-core';

export function catalogAddonReadPermission(slug: string): string {
  return `${slug}:read`;
}

const CATALOG_ADDON_NAV_ICONS: Record<string, string> = {
  properties: 'building',
  crm: 'users',
  hr: 'hr',
  payroll: 'dashboard',
  leave: 'dashboard',
  agents: 'users',
  tenancy: 'building',
  ownership: 'users',
  visitors: 'clock',
  timesheet: 'clock',
  messaging: 'package',
  memo: 'memo',
  'bulk-sms': 'chat',
  calendar: 'dashboard',
  tasks: 'package',
  chat: 'chat',
  reports: 'dashboard',
  'ai-assistant': 'package',
  media: 'package',
};

export function buildCatalogNavItem(
  slug: string,
  name: string,
): NavigationItem {
  return {
    id: slug,
    label: name,
    href: `/${slug}`,
    icon: CATALOG_ADDON_NAV_ICONS[slug] ?? 'package',
    permission: catalogAddonReadPermission(slug),
    addonSlug: slug,
  };
}
