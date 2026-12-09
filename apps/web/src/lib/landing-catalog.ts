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
  FolderKanban,
  GitBranch,
  Landmark,
  Megaphone,
  MessagesSquare,
  PieChart,
  Send,
  Settings2,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';

export type LandingAddonCategory =
  | 'all'
  | 'operations'
  | 'finance'
  | 'hr'
  | 'sales'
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
    id: 'property',
    label: 'Property',
    description: 'Portfolio, tenancy, ownership, and field operations.',
  },
  {
    id: 'all',
    label: 'All',
    description: 'Every capability available on the platform.',
  },
  {
    id: 'operations',
    label: 'Operations',
    description: 'Projects, tasks, and day-to-day property coordination.',
  },
  {
    id: 'finance',
    label: 'Finance',
    description: 'Accounting, rent collections, and portfolio reporting.',
  },
  {
    id: 'hr',
    label: 'People & HR',
    description: 'Employees, payroll, leave, and site workforce management.',
  },
  {
    id: 'sales',
    label: 'Sales & CRM',
    description: 'Leads, contacts, and listing relationships.',
  },
  {
    id: 'communications',
    label: 'Communications',
    description: 'SMS, chat, and team collaboration with tenants and staff.',
  },
  {
    id: 'ai',
    label: 'AI',
    description: 'Intelligent assistance for occupancy and portfolio insights.',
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
    slug: ADDON_SLUGS.PROPERTY_SETTINGS,
    name: 'Property Settings',
    description:
      'Statuses, lookups, and portfolio configuration — included free',
    price: 0,
    isCore: true,
    category: 'property',
    icon: Settings2,
  },
  {
    slug: ADDON_SLUGS.PROPERTIES,
    name: 'Properties',
    description: 'Buildings, units, and portfolio management',
    price: 39,
    popular: true,
    category: 'property',
    icon: Building2,
  },
  {
    slug: ADDON_SLUGS.PROPERTY_LISTINGS,
    name: 'Property Listing',
    description: 'Publish listings for sale or rent with lead capture',
    price: 29,
    popular: true,
    category: 'property',
    icon: Megaphone,
  },
  {
    slug: ADDON_SLUGS.ESTATES,
    name: 'Estates / Communities',
    description:
      'Group properties into estates — free once Properties is active',
    price: 0,
    category: 'property',
    icon: Landmark,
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
    slug: ADDON_SLUGS.TENANCY,
    name: 'Tenancy & Occupancy',
    description: 'Leases, tenants, rent reminders, and occupancy',
    price: 29,
    category: 'property',
    icon: Building2,
  },
  {
    slug: ADDON_SLUGS.PROPERTY_REPORTS,
    name: 'Property Reports & Analytics',
    description: 'Occupancy, collections, and portfolio analytics',
    price: 0,
    category: 'property',
    icon: PieChart,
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
    slug: ADDON_SLUGS.PROJECTS,
    name: 'Projects',
    description: 'Milestones, tasks, and project collaboration',
    price: 29,
    category: 'operations',
    icon: FolderKanban,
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
    slug: ADDON_SLUGS.MEDIA,
    name: 'Media',
    description: 'File storage, folders, uploads, and sharing',
    price: 15,
    category: 'communications',
    icon: FolderKanban,
  },
  {
    slug: ADDON_SLUGS.CALENDAR,
    name: 'Calendar',
    description: 'Shared calendars for teams and operations',
    price: 15,
    category: 'communications',
    icon: Calendar,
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
    slug: ADDON_SLUGS.BULK_SMS,
    name: 'Bulk SMS',
    description:
      'NGN wallet SMS with groups, scheduling, and history — free to install',
    price: 0,
    category: 'communications',
    icon: Send,
  },
  {
    slug: ADDON_SLUGS.AI_ASSISTANT,
    name: 'AI Assistant',
    description: 'Workspace-aware answers, insights, and assistance',
    price: 0,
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
      'A property and real estate workspace for managing listings, tenancy, ownership, rent collection, CRM, and the teams that run your portfolio — with modular addons you activate as you grow.',
  },
  {
    question: 'Who is this platform for?',
    answer:
      'Property managers, landlords, estate developers, letting agencies, and multi-site operators who want one connected system instead of spreadsheets and scattered tools.',
  },
  {
    question: 'Do I have to pay for every feature?',
    answer:
      'No. Core modules such as HR and Property Settings are always included. Free addons (like Estates and AI Assistant) install at no cost. Premium addons include a 7-day trial before billing.',
  },
  {
    question: 'Are some modules extra?',
    answer:
      'Yes. Premium modules such as Properties, CRM, Payroll, and Communications are available in the marketplace. Related screens (Agents, Tenancy, Leave) appear under their parent section once activated.',
  },
  {
    question: 'Can tenants use the platform?',
    answer:
      'Yes. The tenant portal lets residents pay rent, view invoices, and request renewals without needing a full staff account.',
  },
  {
    question: 'Can different teams use the platform?',
    answer:
      'Yes. Each workspace supports multiple users and roles so managers, agents, finance, and site staff can work together with appropriate access.',
  },
  {
    question: 'Can I manage users and permissions?',
    answer:
      'Yes. Role-based access controls who can view, approve, or change property, lease, and financial records.',
  },
  {
    question: 'Is it suitable for a small portfolio?',
    answer:
      'Yes. Start with core modules and free addons, then enable premium modules when your portfolio or team needs them.',
  },
  {
    question: 'Can large organizations use it?',
    answer:
      'Yes. Multi-user workspaces, approval workflows, audit trails, and modular addons support structured operations across departments.',
  },
  {
    question: 'Does it include AI?',
    answer:
      'Yes. The AI Assistant is a free addon that helps you ask questions about your workspace, surface insights, and navigate your data — with sensitive actions respecting your permissions.',
  },
  {
    question: 'Can I integrate payments and messaging?',
    answer:
      'Yes. The platform supports payment checkout (including Paystack for NGN), email notifications, and SMS through the Bulk SMS addon where configured.',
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
