import { RegistryNavItemDto } from '@saas/types';
import {
  ACCOUNTING_NAV_OPERATIONS,
  AccountingNavItem,
  ADDON_SLUGS,
  PERMISSIONS,
  CRM_NAV_OPERATIONS,
  CrmNavItem,
  HR_NAV_OPERATIONS,
  HR_NESTED_ADDON_SLUGS,
  HrNavItem,
  isCoreAddonSlug,
  isNestedPremiumAddonSlug,
  PAYROLL_NAV_OPERATIONS,
  PayrollNavItem,
  PROJECTS_NAV_OPERATIONS,
  PROJECTS_NESTED_ADDON_SLUGS,
  ProjectsNavItem,
  PROPERTIES_NESTED_ADDON_SLUGS,
  PROPERTIES_NAV_OPERATIONS,
  PROPERTIES_SECTION_NAV_ID,
  PropertiesNavItem,
  SUPPRESSED_ADDON_NAV_SLUGS,
} from '@saas/constants';
import {
  Activity,
  Banknote,
  BarChart3,
  BookOpen,
  BookUser,
  Building2,
  Calculator,
  Calendar,
  CalendarDays,
  CircleMinus,
  Clock,
  Columns3,
  Contact,
  CreditCard,
  DoorOpen,
  FileText,
  Flag,
  FolderKanban,
  FolderOpen,
  Folders,
  HeartPulse,
  Image,
  Inbox,
  Kanban,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LineChart,
  List,
  ListTodo,
  Megaphone,
  MessageSquare,
  Network,
  NotebookPen,
  Package,
  Palmtree,
  Percent,
  PieChart,
  Plus,
  Receipt,
  Scale,
  ScrollText,
  Settings,
  Settings2,
  Sigma,
  SlidersHorizontal,
  Sparkles,
  Store,
  Target,
  UserCheck,
  UserPlus,
  Users,
  UsersRound,
  Wallet,
  Wrench,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
  users: Users,
  building: Building2,
  dashboard: LayoutDashboard,
  package: Package,
  payroll: CreditCard,
  leave: Palmtree,
  clock: Clock,
  agents: UserCheck,
  tenancy: DoorOpen,
  ownership: KeyRound,
  'bulk-sms': Megaphone,
  calendar: Calendar,
  tasks: ListTodo,
  projects: FolderKanban,
  chat: MessageSquare,
  reports: BarChart3,
  'ai-assistant': Sparkles,
  crm: Contact,
  hr: UsersRound,
  media: Image,
  calculator: Calculator,
  support: LifeBuoy,

  'properties-listing': List,
  'properties-portfolio': Building2,
  'properties-manage': FolderOpen,
  'properties-new': Plus,
  'properties-estates': Landmark,
  'properties-ownership': KeyRound,
  'properties-tenancy': DoorOpen,
  'properties-reports': PieChart,
  'properties-agents': UserCheck,
  'properties-settings': SlidersHorizontal,

  'hr-overview': HeartPulse,
  'hr-employees': Users,
  'hr-departments': Network,
  'hr-public-holidays': CalendarDays,
  'hr-attendance': Clock,
  'hr-leave': Palmtree,

  'payroll-settings': Receipt,
  'payroll-tax-bands': Percent,
  'payroll-tax-reliefs': Banknote,
  'payroll-deductions': CircleMinus,
  'payroll-salary-structures': Layers,
  'payroll-runs': CreditCard,

  'crm-overview': Contact,
  'crm-contacts-menu': UsersRound,
  'crm-add-lead': UserPlus,
  'crm-manage-leads': BookUser,
  'crm-pipeline': Kanban,
  'crm-contacts': UsersRound,
  'crm-activities': Activity,
  'crm-invoicing': FileText,
  'crm-payments': Wallet,
  'crm-settings': Settings2,

  'accounting-overview': Sigma,
  'accounting-accounts': BookOpen,
  'accounting-journal': NotebookPen,
  'accounting-postings': Inbox,
  'accounting-reconciliation': Scale,
  'accounting-reports': LineChart,
  'accounting-settings': Wrench,

  'projects-overview': Target,
  'projects-list': Folders,
  'projects-tasks': ListTodo,
  'projects-board': Columns3,
  'projects-milestones': Flag,

  'audit-trail': ScrollText,
  settings: Settings,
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
  if (!href) return '/dashboard';
  if (href.startsWith('/dashboard')) return href;
  if (href.startsWith('/')) return `/dashboard${href}`;
  return `/dashboard/${href}`;
}

export function filterNavByPermissions(
  items: RegistryNavItemDto[],
  permissions: Set<string>,
  permissionsReady = true,
): RegistryNavItemDto[] {
  if (!permissionsReady) {
    return items;
  }

  return items
    .filter((item) => !item.permission || permissions.has(item.permission))
    .map((item) => ({
      ...item,
      children: item.children
        ? filterNavByPermissions(item.children, permissions, true)
        : undefined,
    }));
}

/** Hide nav for modules that are not yet available on this workspace. */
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
    if (slug && !isCoreAddonSlug(slug) && !activeAddonSlugs.has(slug)) {
      // Keep an inactive parent when it still has visible children (e.g. core
      // Property Settings under Properties without the PROPERTIES premium addon).
      const hasVisibleChildren = (children?.length ?? 0) > 0;
      if (
        !hasVisibleChildren &&
        (isNestedPremiumAddonSlug(slug) || item.id === slug)
      ) {
        continue;
      }
    }

    result.push({ ...item, children });
  }

  return result;
}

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

function isPropertiesSectionNavItem(item: RegistryNavItemDto): boolean {
  return (
    item.id === PROPERTIES_SECTION_NAV_ID ||
    item.id === ADDON_SLUGS.PROPERTIES ||
    item.addonSlug === ADDON_SLUGS.PROPERTY_SETTINGS
  );
}

const PROPERTIES_SECTION_NAV_SHELL: RegistryNavItemDto = {
  id: PROPERTIES_SECTION_NAV_ID,
  label: 'Properties',
  href: '/properties/settings',
  icon: 'building',
  permission: PERMISSIONS.PROPERTY_READ,
  addonSlug: ADDON_SLUGS.PROPERTY_SETTINGS,
};

/** Core Property Settings owns the sidebar section even if registry payload omits it. */
export function ensurePropertiesSectionNavigation(
  items: RegistryNavItemDto[],
  activeAddonSlugs: Set<string>,
): RegistryNavItemDto[] {
  if (!activeAddonSlugs.has(ADDON_SLUGS.PROPERTY_SETTINGS)) {
    return items;
  }

  if (items.some((item) => isPropertiesSectionNavItem(item))) {
    return items;
  }

  return [...items, PROPERTIES_SECTION_NAV_SHELL];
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
    if (!isPropertiesSectionNavItem(item)) {
      return item;
    }

    return {
      ...item,
      // Section shell stays readable via core Property Settings; children carry
      // their own premium/free addon slugs from PROPERTIES_NAV_OPERATIONS.
      addonSlug: ADDON_SLUGS.PROPERTY_SETTINGS,
      children: PROPERTIES_NAV_OPERATIONS.map((nav) =>
        mapNav(nav, item.permission, ADDON_SLUGS.PROPERTY_SETTINGS),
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

export function enrichAddonNavigation(
  items: RegistryNavItemDto[],
): RegistryNavItemDto[] {
  const enriched = enrichProjectsNavigation(
    enrichCalendarNavigation(
      enrichPropertiesNavigation(
        enrichPayrollNavigation(
          enrichHrNavigation(
            enrichAccountingNavigation(enrichCrmNavigation(items)),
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
  return enriched.filter((item) => {
    // Core Property Settings owns the Properties section; keep it even when
    // the section id matches the nested PROPERTIES premium slug.
    if (isPropertiesSectionNavItem(item)) {
      return true;
    }
    return (
      !nestedOnly.has(item.id) &&
      (!item.addonSlug || !nestedOnly.has(item.addonSlug))
    );
  });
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
    icon: 'bulk-sms',
    permission: 'bulk-sms:read',
    addonSlug: ADDON_SLUGS.BULK_SMS,
  },
  [ADDON_SLUGS.REPORTS]: {
    id: ADDON_SLUGS.REPORTS,
    label: 'Reports',
    href: '/reports',
    icon: 'reports',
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
    if (
      (!isCoreAddonSlug(slug) && !installedAddonSlugs.has(slug)) ||
      presentIds.has(navItem.id)
    ) {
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
  id: string;
  title: string;
  items: AppNavItem[];
};

const dashboardNavItem: AppNavItem = {
  id: 'dashboard',
  href: '/dashboard',
  label: 'Dashboard',
  icon: LayoutDashboard,
};

const auditTrailNavItem: AppNavItem = {
  id: 'audit-trail',
  href: '/dashboard/audit-trail',
  label: 'Audit Trail',
  icon: ScrollText,
};

const marketplaceNavItem: AppNavItem = {
  id: 'marketplace',
  href: '/dashboard/marketplace',
  label: 'Marketplace',
  icon: Store,
};

const billingNavItem: AppNavItem = {
  id: 'billing',
  href: '/dashboard/billing',
  label: 'Billing',
  icon: CreditCard,
};

const supportNavItem: AppNavItem = {
  id: 'support',
  href: '/dashboard/support',
  label: 'Support',
  icon: LifeBuoy,
};

const settingsNavItem: AppNavItem = {
  id: 'settings',
  href: '/dashboard/settings',
  label: 'Settings',
  icon: Settings,
  children: [
    {
      id: 'settings-workspace',
      href: '/dashboard/settings',
      label: 'Organization',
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
};

export const coreNavItems: AppNavItem[] = [
  dashboardNavItem,
  marketplaceNavItem,
  billingNavItem,
  auditTrailNavItem,
  supportNavItem,
  settingsNavItem,
];

const FEATURE_SECTION_ORDER = [
  ADDON_SLUGS.PROPERTIES,
  ADDON_SLUGS.HR,
  ADDON_SLUGS.PAYROLL,
  ADDON_SLUGS.CRM,
  ADDON_SLUGS.ACCOUNTING,
  ADDON_SLUGS.PROJECTS,
];

const OVERVIEW_ITEM_IDS = new Set<string>([
  ADDON_SLUGS.REPORTS,
  ADDON_SLUGS.AI_ASSISTANT,
]);

const COMMUNICATION_ITEM_ORDER = [
  ADDON_SLUGS.CALENDAR,
  ADDON_SLUGS.CHAT,
  ADDON_SLUGS.MEDIA,
  ADDON_SLUGS.BULK_SMS,
];

function orderNavItems(
  items: AppNavItem[],
  order: readonly string[],
): AppNavItem[] {
  const rank = new Map(order.map((id, index) => [id, index]));
  return [...items].sort((left, right) => {
    const leftRank = rank.get(left.id) ?? Number.MAX_SAFE_INTEGER;
    const rightRank = rank.get(right.id) ?? Number.MAX_SAFE_INTEGER;
    if (leftRank !== rightRank) {
      return leftRank - rightRank;
    }
    return left.label.localeCompare(right.label);
  });
}

function iconForNavId(id: string, fallback: LucideIcon): LucideIcon {
  return (
    iconMap[id] ??
    iconMap[id.replace(/^[^-]+-/, '')] ??
    iconMap[id.split('-').pop() ?? ''] ??
    fallback
  );
}

function toSectionItem(
  child: AppNavChild,
  fallbackIcon: LucideIcon,
): AppNavItem {
  return {
    id: child.id,
    href: child.href,
    label: child.label,
    icon: iconForNavId(child.id, fallbackIcon),
    children: child.children?.length ? child.children : undefined,
  };
}

export function buildNavSections(addonItems: AppNavItem[]): AppNavSection[] {
  const overviewExtras: AppNavItem[] = [];
  const communicationItems: AppNavItem[] = [];
  const featureSections: AppNavSection[] = [];

  for (const item of orderNavItems(addonItems, FEATURE_SECTION_ORDER)) {
    if (item.children?.length) {
      featureSections.push({
        id: item.id,
        title: item.label,
        items: item.children.map((child) => toSectionItem(child, item.icon)),
      });
      continue;
    }

    const leaf = { ...item, children: undefined };
    if (OVERVIEW_ITEM_IDS.has(item.id)) {
      overviewExtras.push(leaf);
      continue;
    }
    communicationItems.push(leaf);
  }

  const sections: AppNavSection[] = [
    {
      id: 'overview',
      title: 'Overview',
      items: [
        dashboardNavItem,
        ...orderNavItems(overviewExtras, [
          ADDON_SLUGS.REPORTS,
          ADDON_SLUGS.AI_ASSISTANT,
        ]),
      ],
    },
    ...featureSections,
  ];

  if (communicationItems.length > 0) {
    sections.push({
      id: 'communication',
      title: 'Communication',
      items: orderNavItems(communicationItems, COMMUNICATION_ITEM_ORDER),
    });
  }

  sections.push({
    id: 'manage',
    title: 'Manage',
    items: [
      marketplaceNavItem,
      billingNavItem,
      supportNavItem,
      auditTrailNavItem,
      settingsNavItem,
    ],
  });

  return sections.filter((section) => section.items.length > 0);
}

export type { LucideProps };
