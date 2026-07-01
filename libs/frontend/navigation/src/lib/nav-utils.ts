import { RegistryNavItemDto } from '@saas/types';
import {
  ACCOUNTING_NAV_OPERATIONS,
  AccountingNavItem,
  CRM_NAV_OPERATIONS,
  CrmNavItem,
  HR_NAV_OPERATIONS,
  HR_NESTED_ADDON_SLUGS,
  HrNavItem,
} from '@saas/constants';
import {
  BarChart3,
  Bot,
  Building2,
  Calculator,
  Calendar,
  ClipboardCheck,
  CreditCard,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Package,
  Search,
  Settings,
  Store,
  UserCheck,
  Users,
  UsersRound,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
  users: Users,
  building: Building2,
  dashboard: LayoutDashboard,
  package: Package,
  payroll: CreditCard,
  leave: Calendar,
  inspection: Search,
  agents: UserCheck,
  'rent-collection': CreditCard,
  visitors: UserCheck,
  messaging: Mail,
  calendar: Calendar,
  tasks: ClipboardCheck,
  chat: MessageSquare,
  reports: BarChart3,
  'ai-assistant': Bot,
  crm: Users,
  hr: UsersRound,
  media: Package,
  store: Store,
  calculator: Calculator,
};

export function resolveNavIcon(name?: string): LucideIcon {
  if (!name) return Package;
  return iconMap[name] ?? iconMap[name.replace(/-/g, '_')] ?? Package;
}

/** @deprecated Use resolveNavIcon for Lucide icons */
export function resolveNavIconClass(name?: string): string {
  if (!name) return 'ri-circle-line';
  const legacy: Record<string, string> = {
    users: 'ri-group-line',
    building: 'ri-community-line',
    dashboard: 'ri-dashboard-2-line',
    package: 'ri-store-2-line',
    crm: 'ri-group-line',
  };
  return legacy[name] ?? 'ri-apps-line';
}

export function normalizeNavHref(href: string): string {
  if (href.startsWith('/dashboard')) return href;
  if (href.startsWith('/')) return `/dashboard${href}`;
  return `/dashboard/${href}`;
}

export function filterNavByPermissions(
  items: RegistryNavItemDto[],
  permissions: Set<string>,
): RegistryNavItemDto[] {
  return items
    .filter((item) => !item.permission || permissions.has(item.permission))
    .map((item) => ({
      ...item,
      children: item.children
        ? filterNavByPermissions(item.children, permissions)
        : undefined,
    }));
}

/** Ensures CRM always exposes its full operations sub-menu from constants */
export function enrichCrmNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const mapNav = (
    nav: CrmNavItem,
    permission?: string,
    addonSlug?: string,
  ): RegistryNavItemDto => ({
    id: nav.id,
    label: nav.label,
    href: nav.href,
    permission,
    addonSlug,
    children: nav.children?.map((child) =>
      mapNav(child, permission, addonSlug),
    ),
  });

  return items.map((item) => {
    if (item.id !== 'crm') {
      return item;
    }

    return {
      ...item,
      children: CRM_NAV_OPERATIONS.map((nav) =>
        mapNav(nav, item.permission, item.addonSlug),
      ),
    };
  });
}

/** Ensures Accounting always exposes its full operations sub-menu from constants */
export function enrichAccountingNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const mapNav = (
    nav: AccountingNavItem,
    permission?: string,
    addonSlug?: string,
  ): RegistryNavItemDto => ({
    id: nav.id,
    label: nav.label,
    href: nav.href,
    permission,
    addonSlug,
    children: nav.children?.map((child) =>
      mapNav(child, permission, addonSlug),
    ),
  });

  return items.map((item) => {
    if (item.id !== 'accounting') {
      return item;
    }

    return {
      ...item,
      children: ACCOUNTING_NAV_OPERATIONS.map((nav) =>
        mapNav(nav, item.permission, item.addonSlug),
      ),
    };
  });
}

/** Ensures HR always exposes its full operations sub-menu from constants */
export function enrichHrNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const mapNav = (
    nav: HrNavItem,
    permission?: string,
    addonSlug?: string,
  ): RegistryNavItemDto => ({
    id: nav.id,
    label: nav.label,
    href: nav.href,
    permission,
    addonSlug: nav.premiumAddonSlug ?? addonSlug,
    children: nav.children?.map((child) =>
      mapNav(child, permission, nav.premiumAddonSlug ?? addonSlug),
    ),
  });

  return items.map((item) => {
    if (item.id !== 'hr') {
      return item;
    }

    return {
      ...item,
      children: HR_NAV_OPERATIONS.map((nav) =>
        mapNav(nav, item.permission, item.addonSlug),
      ),
    };
  });
}

export function enrichAddonNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const enriched = enrichHrNavigation(
    enrichAccountingNavigation(enrichCrmNavigation(items)),
  );
  const nestedOnly = new Set<string>(HR_NESTED_ADDON_SLUGS);
  return enriched.filter((item) => !nestedOnly.has(item.id));
}

export type AppNavChild = {
  id: string;
  href: string;
  label: string;
  children?: AppNavChild[];
};

export type AppNavItem = {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
  children?: AppNavChild[];
};

export type AppNavSection = {
  title: string;
  items: AppNavItem[];
};

export const coreNavItems: AppNavItem[] = [
  {
    id: 'dashboard',
    href: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'properties',
    href: '/dashboard/properties',
    label: 'Properties',
    icon: Building2,
    children: [
      {
        id: 'properties-list',
        href: '/dashboard/properties',
        label: 'All properties',
      },
      {
        id: 'properties-new',
        href: '/dashboard/properties/new',
        label: 'Add Property',
      },
      {
        id: 'properties-settings',
        href: '/dashboard/properties/settings',
        label: 'Settings',
      },
    ],
  },
  {
    id: 'marketplace',
    href: '/dashboard/marketplace',
    label: 'Marketplace',
    icon: Store,
  },
  {
    id: 'billing',
    href: '/dashboard/billing',
    label: 'Billing',
    icon: CreditCard,
  },
  {
    id: 'settings',
    href: '/dashboard/settings',
    label: 'Settings',
    icon: Settings,
  },
];

export function buildNavSections(addonItems: AppNavItem[]): AppNavSection[] {
  const sections: AppNavSection[] = [
    {
      title: 'Overview',
      items: [coreNavItems[0]],
    },
    {
      title: 'Portfolio',
      items: [coreNavItems[1]],
    },
  ];

  if (addonItems.length > 0) {
    sections.push({
      title: 'Extensions',
      items: addonItems,
    });
  }

  sections.push({
    title: 'Manage',
    items: [coreNavItems[2], coreNavItems[3], coreNavItems[4]],
  });

  return sections;
}

export type { LucideProps };
