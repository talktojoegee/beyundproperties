import { RegistryNavItemDto } from '@saas/types';
import {
  ACCOUNTING_NAV_OPERATIONS,
  AccountingNavItem,
  ADDON_SLUGS,
  CRM_NAV_OPERATIONS,
  CONTENT_CREATOR_NAV,
  ContentCreatorNavItem,
  CrmNavItem,
  HR_NAV_OPERATIONS,
  HR_NESTED_ADDON_SLUGS,
  HrNavItem,
  isNestedPremiumAddonSlug,
  LOGISTICS_NAV_OPERATIONS,
  LogisticsNavItem,
  PAYROLL_NAV_OPERATIONS,
  PayrollNavItem,
  PORTFOLIO_ADDON_SLUGS,
  PROJECTS_NAV_OPERATIONS,
  PROJECTS_NESTED_ADDON_SLUGS,
  ProjectsNavItem,
  PROPERTIES_NESTED_ADDON_SLUGS,
  PROPERTIES_NAV_OPERATIONS,
  PropertiesNavItem,
  SUPPRESSED_ADDON_NAV_SLUGS,
  WORKFLOW_NAV_OPERATIONS,
  WorkflowNavItem,
} from '@saas/constants';
import {
  BarChart3,
  Bot,
  Building2,
  Calculator,
  Calendar,
  ClipboardCheck,
  ClipboardList,
  Clock,
  GitBranch,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  Mail,
  MessageSquare,
  Package,
  Settings,
  ScrollText,
  Store,
  Truck,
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
  clock: Clock,
  agents: UserCheck,
  tenancy: Building2,
  ownership: Users,
  visitors: Clock,
  timesheet: Clock,
  messaging: Mail,
  memo: ScrollText,
  'bulk-sms': MessageSquare,
  calendar: Calendar,
  tasks: ClipboardCheck,
  projects: FolderKanban,
  chat: MessageSquare,
  reports: BarChart3,
  'ai-assistant': Bot,
  crm: Users,
  hr: UsersRound,
  media: Package,
  store: Store,
  calculator: Calculator,
  support: LifeBuoy,
  workflow: GitBranch,
  truck: Truck,
  logistics: Truck,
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

/** Hide nav for installed-but-deactivated addons; gate nested premium children (e.g. Leave under HR). */
export function filterNavByAddonEntitlements(
  items: RegistryNavItemDto[],
  activeAddonSlugs: Set<string>,
): RegistryNavItemDto[] {
  const result: RegistryNavItemDto[] = [];

  for (const item of items) {
    const children = item.children
      ? filterNavByAddonEntitlements(item.children, activeAddonSlugs)
      : undefined;

    const slug = item.addonSlug;
    if (slug) {
      if (isNestedPremiumAddonSlug(slug) && !activeAddonSlugs.has(slug)) {
        continue;
      }
      if (
        !isNestedPremiumAddonSlug(slug) &&
        item.id === slug &&
        !activeAddonSlugs.has(slug)
      ) {
        continue;
      }
    }

    result.push({ ...item, children });
  }

  return result;
}

/** Ensures Content Creator always exposes its full sub-menu from constants */
export function enrichContentCreatorNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const mapNav = (
    nav: ContentCreatorNavItem,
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
    if (item.id !== 'content-creator') {
      return item;
    }

    return {
      ...item,
      children: CONTENT_CREATOR_NAV.map((nav) =>
        mapNav(nav, item.permission, item.addonSlug),
      ),
    };
  });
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

/** Ensures Payroll always exposes its full operations sub-menu from constants */
export function enrichPayrollNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const mapNav = (
    nav: PayrollNavItem,
    permission?: string,
    addonSlug?: string,
  ): RegistryNavItemDto => ({
    id: nav.id,
    label: nav.label,
    href: nav.href,
    permission,
    addonSlug,
  });

  return items.map((item) => {
    if (item.id !== ADDON_SLUGS.PAYROLL) {
      return item;
    }

    return {
      ...item,
      children: PAYROLL_NAV_OPERATIONS.map((nav) =>
        mapNav(nav, item.permission, item.addonSlug),
      ),
    };
  });
}

/** Calendar is a single top-level nav item — no sub-menu. */
export function enrichCalendarNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  return items.map((item) => {
    if (item.id !== ADDON_SLUGS.CALENDAR) {
      return item;
    }

    return {
      ...item,
      children: undefined,
    };
  });
}

/** Ensures Properties always exposes its full operations sub-menu from constants */
export function enrichPropertiesNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const mapNav = (
    nav: PropertiesNavItem,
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
    if (item.id !== ADDON_SLUGS.PROPERTIES) {
      return item;
    }

    return {
      ...item,
      children: PROPERTIES_NAV_OPERATIONS.map((nav) =>
        mapNav(nav, item.permission, item.addonSlug),
      ),
    };
  });
}

/** Ensures Projects always exposes its full operations sub-menu from constants */
export function enrichProjectsNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const mapNav = (
    nav: ProjectsNavItem,
    permission?: string,
    addonSlug?: string,
  ): RegistryNavItemDto => ({
    id: nav.id,
    label: nav.label,
    href: nav.href,
    permission,
    addonSlug,
  });

  return items.map((item) => {
    if (item.id !== ADDON_SLUGS.PROJECTS) {
      return item;
    }

    return {
      ...item,
      children: PROJECTS_NAV_OPERATIONS.map((nav) =>
        mapNav(nav, item.permission, item.addonSlug),
      ),
    };
  });
}

/** Ensures Workflow always exposes its full operations sub-menu from constants */
export function enrichWorkflowNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const mapNav = (
    nav: WorkflowNavItem,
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
    if (item.id !== ADDON_SLUGS.WORKFLOW) {
      return item;
    }

    return {
      ...item,
      label: 'Workflow',
      children: WORKFLOW_NAV_OPERATIONS.map((nav) =>
        mapNav(nav, item.permission, item.addonSlug),
      ),
    };
  });
}

/** Ensures Logistics always exposes its full operations sub-menu from constants */
export function enrichLogisticsNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const mapNav = (
    nav: LogisticsNavItem,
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
    if (item.id !== ADDON_SLUGS.LOGISTICS) {
      return item;
    }

    return {
      ...item,
      label: 'Logistics',
      icon: item.icon ?? 'truck',
      children: LOGISTICS_NAV_OPERATIONS.map((nav) =>
        mapNav(nav, item.permission, item.addonSlug),
      ),
    };
  });
}

export function enrichAddonNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const enriched = enrichContentCreatorNavigation(
    enrichLogisticsNavigation(
      enrichWorkflowNavigation(
        enrichProjectsNavigation(
          enrichCalendarNavigation(
            enrichPropertiesNavigation(
              enrichPayrollNavigation(
                enrichHrNavigation(
                  enrichAccountingNavigation(enrichCrmNavigation(items)),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  const nestedOnly = new Set<string>([
    ...HR_NESTED_ADDON_SLUGS,
    ...PROPERTIES_NESTED_ADDON_SLUGS,
    ...PROJECTS_NESTED_ADDON_SLUGS,
    ...SUPPRESSED_ADDON_NAV_SLUGS,
  ]);
  return enriched.filter(
    (item) =>
      !nestedOnly.has(item.id) &&
      (!item.addonSlug || !nestedOnly.has(item.addonSlug)),
  );
}

const DEDICATED_ADDON_NAV_OVERRIDES: Record<string, RegistryNavItemDto> = {
  [ADDON_SLUGS.MEDIA]: {
    id: ADDON_SLUGS.MEDIA,
    label: 'Media',
    href: '/media',
    icon: 'media',
    permission: 'media:read',
    addonSlug: ADDON_SLUGS.MEDIA,
  },
  [ADDON_SLUGS.BULK_SMS]: {
    id: ADDON_SLUGS.BULK_SMS,
    label: 'Bulk SMS',
    href: '/bulk-sms',
    icon: 'chat',
    permission: 'bulk-sms:read',
    addonSlug: ADDON_SLUGS.BULK_SMS,
  },
  [ADDON_SLUGS.REPORTS]: {
    id: ADDON_SLUGS.REPORTS,
    label: 'Reports',
    href: '/reports',
    icon: 'dashboard',
    permission: 'reports:read',
    addonSlug: ADDON_SLUGS.REPORTS,
  },
};

/** Ensures installed addons with dedicated dashboard routes still appear in the sidebar. */
export function enrichInstalledDedicatedAddonNavigation(
  items: RegistryNavItemDto[],
  installedAddonSlugs: Set<string>,
): RegistryNavItemDto[] {
  const presentIds = new Set(items.map((item) => item.id));
  const merged = [...items];

  for (const [slug, navItem] of Object.entries(DEDICATED_ADDON_NAV_OVERRIDES)) {
    if (!installedAddonSlugs.has(slug) || presentIds.has(navItem.id)) {
      continue;
    }
    merged.push(navItem);
  }

  merged.sort((left, right) => left.label.localeCompare(right.label));
  return merged;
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
    id: 'audit-trail',
    href: '/dashboard/audit-trail',
    label: 'Audit Trail',
    icon: ClipboardList,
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
    id: 'support',
    href: '/dashboard/support',
    label: 'Support',
    icon: LifeBuoy,
  },
  {
    id: 'settings',
    href: '/dashboard/settings',
    label: 'Settings',
    icon: Settings,
    children: [
      {
        id: 'settings-workspace',
        href: '/dashboard/settings',
        label: 'Workspace',
      },
      {
        id: 'settings-team-access',
        href: '/dashboard/settings/team-access',
        label: 'Team access',
      },
      {
        id: 'settings-roles',
        href: '/dashboard/settings/roles',
        label: 'Roles & permissions',
      },
    ],
  },
];

export function buildNavSections(addonItems: AppNavItem[]): AppNavSection[] {
  const portfolioSlugs = new Set<string>(PORTFOLIO_ADDON_SLUGS);
  const portfolioItems = addonItems.filter((item) =>
    portfolioSlugs.has(item.id),
  );
  const extensionItems = addonItems.filter(
    (item) => !portfolioSlugs.has(item.id),
  );

  const sections: AppNavSection[] = [
    {
      title: 'Overview',
      items: [coreNavItems[0]],
    },
  ];

  if (portfolioItems.length > 0) {
    sections.push({
      title: 'Portfolio',
      items: portfolioItems,
    });
  }

  if (extensionItems.length > 0) {
    sections.push({
      title: 'Extensions',
      items: extensionItems,
    });
  }

  sections.push({
    title: 'Manage',
    items: [
      coreNavItems[2],
      coreNavItems[3],
      coreNavItems[4],
      coreNavItems[1],
      coreNavItems[5],
    ],
  });

  return sections;
}

export type { LucideProps };
