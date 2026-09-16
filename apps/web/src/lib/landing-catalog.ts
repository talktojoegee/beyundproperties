import {
  ADDON_SLUGS,
  ADDON_TRIAL_DAYS,
  DEFAULT_PLATFORM_CURRENCY,
  getAddonMarketing,
  getPlatformCurrency,
} from '@saas/constants';
import type { LucideIcon } from 'lucide-react';
import {
  Bot,
  Building2,
  Calculator,
  Calendar,
  Clock,
  FolderKanban,
  GitBranch,
  Landmark,
  MessageSquare,
  ScrollText,
  MessagesSquare,
  Package,
  PieChart,
  Send,
  Sparkles,
  Truck,
  UserCheck,
  Users,
  Wallet,
  Workflow,
} from 'lucide-react';

export type LandingAddonCategory =
  | 'all'
  | 'operations'
  | 'finance'
  | 'hr'
  | 'sales'
  | 'logistics'
  | 'property'
  | 'communications'
  | 'ai';

export interface LandingAddonCategoryMeta {
  id: LandingAddonCategory;
  label: string;
  description: string;
}

export interface LandingAddon {
  slug: string;
  name: string;
  shortDescription: string;
  category: Exclude<LandingAddonCategory, 'all'>;
  icon: LucideIcon;
  priceMonthly: number;
  isCore?: boolean;
  popular?: boolean;
  features: string[];
  exploreHref: string;
}

export const LANDING_ADDON_CATEGORIES: LandingAddonCategoryMeta[] = [
  {
    id: 'all',
    label: 'All',
    description: 'Every capability available on the platform.',
  },
  {
    id: 'operations',
    label: 'Operations',
    description: 'Workflows, projects, tasks, and day-to-day coordination.',
  },
  {
    id: 'finance',
    label: 'Finance',
    description: 'Accounting, collections, and business reporting.',
  },
  {
    id: 'hr',
    label: 'People & HR',
    description:
      'Employees, payroll, leave, timesheets, and workforce management.',
  },
  {
    id: 'sales',
    label: 'Sales & CRM',
    description: 'Leads, contacts, and customer relationships.',
  },
  {
    id: 'logistics',
    label: 'Logistics',
    description: 'Shipments, riders, tracking, and delivery operations.',
  },
  {
    id: 'property',
    label: 'Property',
    description: 'Portfolio, tenancy, ownership, and field operations.',
  },
  {
    id: 'communications',
    label: 'Communications',
    description: 'Memo, SMS, chat, and team collaboration.',
  },
  {
    id: 'ai',
    label: 'AI',
    description: 'Intelligent assistance and workspace insights.',
  },
];

const CATALOG_SEEDS: Array<{
  slug: string;
  name: string;
  description: string;
  price: number;
  isCore?: boolean;
  popular?: boolean;
  category: Exclude<LandingAddonCategory, 'all'>;
  icon: LucideIcon;
}> = [
  {
    slug: ADDON_SLUGS.PROPERTIES,
    name: 'Properties',
    description: 'Buildings, units, owners, and portfolio settings',
    price: 39,
    popular: true,
    category: 'property',
    icon: Building2,
  },
  {
    slug: ADDON_SLUGS.CRM,
    name: 'CRM',
    description: 'Leads, contacts, and sales pipeline management',
    price: 29,
    popular: true,
    category: 'sales',
    icon: Users,
  },
  {
    slug: ADDON_SLUGS.ACCOUNTING,
    name: 'Accounting',
    description: 'Chart of accounts, ledger, and CRM journal posting',
    price: 45,
    category: 'finance',
    icon: Calculator,
  },
  {
    slug: ADDON_SLUGS.HR,
    name: 'HR',
    description: 'Employee directory and departments — included free',
    price: 0,
    isCore: true,
    popular: true,
    category: 'hr',
    icon: UserCheck,
  },
  {
    slug: ADDON_SLUGS.WORKFLOW,
    name: 'Workflow & Approvals',
    description: 'Multi-step approvals with audit trails',
    price: 29,
    popular: true,
    category: 'operations',
    icon: Workflow,
  },
  {
    slug: ADDON_SLUGS.PAYROLL,
    name: 'Payroll',
    description: 'Payslips, statutory deductions, and payroll runs',
    price: 49,
    category: 'hr',
    icon: Wallet,
  },
  {
    slug: ADDON_SLUGS.LEAVE,
    name: 'Leave Management',
    description: 'Leave requests, balances, and manager approvals',
    price: 19,
    category: 'hr',
    icon: Calendar,
  },
  {
    slug: ADDON_SLUGS.TIMESHEET,
    name: 'Timesheet',
    description: 'Clock in/out, weekly timesheets, overtime, and approvals',
    price: 15,
    category: 'hr',
    icon: Clock,
  },
  {
    slug: ADDON_SLUGS.MEDIA,
    name: 'Media',
    description: 'File storage, folders, uploads, and sharing',
    price: 15,
    category: 'operations',
    icon: FolderKanban,
  },
  {
    slug: ADDON_SLUGS.AGENTS,
    name: 'Agents',
    description: 'Field agents, territories, and visit tracking',
    price: 35,
    category: 'property',
    icon: UserCheck,
  },
  {
    slug: ADDON_SLUGS.TENANCY,
    name: 'Tenancy & Occupancy',
    description: 'Leases, tenants, rent reminders, and occupancy',
    price: 29,
    category: 'property',
    icon: Building2,
  },
  {
    slug: ADDON_SLUGS.OWNERSHIP,
    name: 'Ownership & Allocation',
    description: 'Owners, co-ownership, and allocation workflows',
    price: 29,
    category: 'property',
    icon: Landmark,
  },
  {
    slug: ADDON_SLUGS.MEMO,
    name: 'Memo',
    description: 'Formal office memos, circulars, and staff notices',
    price: 20,
    category: 'communications',
    icon: ScrollText,
  },
  {
    slug: ADDON_SLUGS.BULK_SMS,
    name: 'Bulk SMS',
    description: 'NGN wallet SMS with groups, scheduling, and history',
    price: 0,
    category: 'communications',
    icon: Send,
  },
  {
    slug: ADDON_SLUGS.CALENDAR,
    name: 'Calendar',
    description: 'Shared calendars for teams and operations',
    price: 0,
    category: 'operations',
    icon: Calendar,
  },
  {
    slug: ADDON_SLUGS.LOGISTICS,
    name: 'Logistics & Parcel Management',
    description: 'Shipments, riders, hubs, COD, and public tracking',
    price: 49,
    popular: true,
    category: 'logistics',
    icon: Truck,
  },
  {
    slug: ADDON_SLUGS.TASKS,
    name: 'Tasks',
    description: 'Task assignments across teams and workflows',
    price: 15,
    category: 'operations',
    icon: GitBranch,
  },
  {
    slug: ADDON_SLUGS.PROJECTS,
    name: 'Projects',
    description: 'Milestones, tasks, and project collaboration',
    price: 29,
    category: 'operations',
    icon: FolderKanban,
  },
  {
    slug: ADDON_SLUGS.CHAT,
    name: 'Chat',
    description:
      'Team chat with groups, emoji, Media file sharing, and notifications',
    price: 20,
    category: 'communications',
    icon: MessagesSquare,
  },
  {
    slug: ADDON_SLUGS.REPORTS,
    name: 'Reports',
    description: 'Free KPIs and insights from your active addons',
    price: 0,
    category: 'operations',
    icon: PieChart,
  },
  {
    slug: ADDON_SLUGS.AI_ASSISTANT,
    name: 'AI Assistant',
    description: 'Workspace-aware answers, insights, and assistance',
    price: 59,
    popular: true,
    category: 'ai',
    icon: Bot,
  },
];

export const LANDING_ADDONS: LandingAddon[] = CATALOG_SEEDS.map((seed) => {
  const marketing = getAddonMarketing(seed.slug);
  return {
    slug: seed.slug,
    name: seed.name,
    shortDescription: seed.description,
    category: seed.category,
    icon: seed.icon,
    priceMonthly: seed.price,
    isCore: seed.isCore,
    popular: seed.popular,
    features: marketing.businessBenefits.slice(0, 3),
    exploreHref: '/register',
  };
});

export const LANDING_TRIAL_DAYS = ADDON_TRIAL_DAYS;

export const LANDING_FAQ = [
  {
    question: 'What is this platform?',
    answer:
      'A modular business management platform where your organization runs operations from one workspace — properties, people, finance, logistics, CRM, workflows, and more — activated through addons you choose.',
  },
  {
    question: 'Who is this platform for?',
    answer:
      'Growing businesses, professional services firms, property operators, logistics teams, and multi-department organizations that want one connected system instead of scattered tools.',
  },
  {
    question: 'Do I have to pay for every feature?',
    answer:
      'No. The platform is designed around a modular model. You choose the capabilities your organization needs and add more as your requirements grow.',
  },
  {
    question: 'Can I add addons later?',
    answer:
      'Yes. Start with what you need today and activate additional addons from your workspace marketplace whenever your business is ready.',
  },
  {
    question: 'Can different departments use the platform?',
    answer:
      'Yes. Each workspace supports multiple users, roles, and permissions so finance, HR, operations, and field teams can work in one place with appropriate access.',
  },
  {
    question: 'Can I manage users and permissions?',
    answer:
      'Yes. Role-based access and permissions control who can view, approve, or change data across modules in your organization.',
  },
  {
    question: 'Is the platform suitable for small businesses?',
    answer:
      'Yes. You can start with a focused set of addons and scale without switching platforms as your team and processes grow.',
  },
  {
    question: 'Can large organizations use it?',
    answer:
      'Yes. Multi-user workspaces, approval workflows, audit trails, and modular addons support structured operations across departments.',
  },
  {
    question: 'Can I automate approval processes?',
    answer:
      'Yes. The Workflow & Approvals addon routes requests through configurable multi-step chains with full history and authorization limits.',
  },
  {
    question: 'Does it include AI?',
    answer:
      'Yes. The AI Assistant addon helps you ask questions about your workspace, surface insights, and get help navigating your data — with sensitive actions respecting your permissions.',
  },
  {
    question: 'Can I integrate payments and messaging?',
    answer:
      'Yes. The platform supports payment checkout (including Paystack for NGN), email notifications, and SMS capabilities through addons like Bulk SMS where configured.',
  },
] as const;

export function filterLandingAddons(
  addons: LandingAddon[],
  category: LandingAddonCategory,
  query: string,
): LandingAddon[] {
  const q = query.trim().toLowerCase();
  return addons.filter((addon) => {
    const matchesCategory = category === 'all' || addon.category === category;
    const matchesQuery =
      !q ||
      addon.name.toLowerCase().includes(q) ||
      addon.shortDescription.toLowerCase().includes(q) ||
      addon.features.some((f) => f.toLowerCase().includes(q));
    return matchesCategory && matchesQuery;
  });
}

export function applyLandingAddonPrices(
  addons: LandingAddon[],
  prices: Array<{
    slug: string;
    price: number;
    isCore?: boolean;
    name?: string;
  }>,
): LandingAddon[] {
  if (!prices.length) {
    return addons;
  }

  const bySlug = new Map(prices.map((item) => [item.slug, item]));
  return addons.map((addon) => {
    const live = bySlug.get(addon.slug);
    if (!live) {
      return addon;
    }
    return {
      ...addon,
      name: live.name?.trim() || addon.name,
      priceMonthly: live.isCore ? 0 : Number(live.price) || 0,
      isCore: live.isCore ?? addon.isCore,
    };
  });
}

export function formatLandingPrice(
  price: number,
  currencyCode: string = DEFAULT_PLATFORM_CURRENCY,
): string {
  if (price <= 0) return 'Free';
  const currency = getPlatformCurrency(currencyCode);
  const formatted = new Intl.NumberFormat(currency.locale, {
    style: 'currency',
    currency: currency.code,
    maximumFractionDigits: 0,
  }).format(price);
  return `From ${formatted}/mo`;
}
