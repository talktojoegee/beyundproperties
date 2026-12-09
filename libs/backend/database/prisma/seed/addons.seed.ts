import {
  ADDON_SLUGS,
  ADDON_TRIAL_DAYS,
  getAddonMarketing,
} from '@saas/constants';
import { Prisma } from '../../src/generated/prisma/client';

export interface AddonCatalogSeed {
  slug: string;
  name: string;
  version: string;
  description: string;
  price: number;
  isCore?: boolean;
  /** Override default trial length. Use 0 for pay-first (no free trial). */
  trialDays?: number;
  dependencies?: string[];
}

/**
 * Catalog defaults for new workspaces.
 * - Core: always on, price 0, no trial
 * - Free: price 0, install then activate
 * - Premium: price > 0, default 7-day trial unless trialDays is set
 *
 * Existing rows keep admin-edited price / isCore / billing on update.
 */
export const ADDON_CATALOG_SEEDS: AddonCatalogSeed[] = [
  {
    slug: ADDON_SLUGS.PROPERTY_SETTINGS,
    name: 'Property Settings',
    version: '1.0.0',
    description:
      'Property statuses, lookup options, and workspace property configuration',
    price: 0,
    isCore: true,
    trialDays: 0,
  },
  {
    slug: ADDON_SLUGS.PROPERTIES,
    name: 'Properties',
    version: '1.0.0',
    description:
      'Portfolio management for buildings, units, and property records',
    price: 39,
    dependencies: [ADDON_SLUGS.PROPERTY_SETTINGS],
  },
  {
    slug: ADDON_SLUGS.PROPERTY_LISTINGS,
    name: 'Property Listing',
    version: '1.0.0',
    description: 'Publish and manage property listings for sale or rent',
    price: 29,
    dependencies: [ADDON_SLUGS.PROPERTIES],
  },
  {
    slug: ADDON_SLUGS.ESTATES,
    name: 'Estates / Communities',
    version: '1.0.0',
    description: 'Group properties into estates and communities',
    price: 0,
    dependencies: [ADDON_SLUGS.PROPERTIES],
  },
  {
    slug: ADDON_SLUGS.OWNERSHIP,
    name: 'Ownership & Allocation',
    version: '1.0.0',
    description:
      'Owners directory, ownership records, allocation requests, and transfers',
    price: 29,
    dependencies: [ADDON_SLUGS.PROPERTIES],
  },
  {
    slug: ADDON_SLUGS.TENANCY,
    name: 'Tenancy & Occupancy',
    version: '1.0.0',
    description:
      'Tenant registration, leases, occupancy, renewals, and rent reminders',
    price: 29,
    dependencies: [ADDON_SLUGS.PROPERTIES],
  },
  {
    slug: ADDON_SLUGS.PROPERTY_REPORTS,
    name: 'Property Reports & Analytics',
    version: '1.0.0',
    description: 'Occupancy, collections, and portfolio analytics',
    price: 0,
    dependencies: [ADDON_SLUGS.PROPERTIES],
  },
  {
    slug: ADDON_SLUGS.AGENTS,
    name: 'Agents',
    version: '1.0.0',
    description: 'Field agent management, assignments, and commissions',
    price: 35,
    dependencies: [ADDON_SLUGS.PROPERTIES],
  },
  {
    slug: ADDON_SLUGS.HR,
    name: 'HR',
    version: '1.0.0',
    description: 'Employee directory and department management',
    price: 0,
    isCore: true,
    trialDays: 0,
  },
  {
    slug: ADDON_SLUGS.LEAVE,
    name: 'Leave Management',
    version: '1.0.0',
    description: 'Employee leave requests and approvals',
    price: 19,
    dependencies: [ADDON_SLUGS.HR],
  },
  {
    slug: ADDON_SLUGS.PAYROLL,
    name: 'Payroll',
    version: '1.0.0',
    description: 'Payroll processing and payslip management',
    price: 49,
    dependencies: [ADDON_SLUGS.HR],
  },
  {
    slug: ADDON_SLUGS.CRM,
    name: 'CRM',
    version: '1.0.0',
    description: 'Customer relationship management for leads and contacts',
    price: 29,
  },
  {
    slug: ADDON_SLUGS.ACCOUNTING,
    name: 'Accounting',
    version: '1.0.0',
    description:
      'Double-entry ledger, chart of accounts, and CRM journal posting',
    price: 45,
    dependencies: [ADDON_SLUGS.CRM],
  },
  {
    slug: ADDON_SLUGS.PROJECTS,
    name: 'Projects',
    version: '1.0.0',
    description: 'Project planning, milestones, tasks, and team collaboration',
    price: 29,
  },
  {
    slug: ADDON_SLUGS.TASKS,
    name: 'Tasks',
    version: '1.0.0',
    description: 'Task management and assignments under Projects',
    price: 15,
    dependencies: [ADDON_SLUGS.PROJECTS],
  },
  {
    slug: ADDON_SLUGS.AI_ASSISTANT,
    name: 'AI Assistant',
    version: '1.0.0',
    description: 'AI-powered insights and automation for your portfolio',
    price: 0,
  },
  {
    slug: ADDON_SLUGS.MEDIA,
    name: 'Media',
    version: '1.0.0',
    description: 'Central file storage, folders, uploads, and sharing',
    price: 15,
  },
  {
    slug: ADDON_SLUGS.CALENDAR,
    name: 'Calendar',
    version: '1.0.0',
    description: 'Shared calendars and scheduling for property teams',
    price: 15,
  },
  {
    slug: ADDON_SLUGS.CHAT,
    name: 'Chat',
    version: '1.0.0',
    description:
      'Real-time team chat with groups, emoji, file sharing, and notifications',
    price: 20,
    dependencies: [ADDON_SLUGS.MEDIA],
  },
  {
    slug: ADDON_SLUGS.BULK_SMS,
    name: 'Bulk SMS',
    version: '1.0.0',
    description:
      'Send SMS reminders and announcements — NGN wallet, phone groups, scheduling, and delivery history',
    price: 0,
    trialDays: 0,
  },
  {
    slug: ADDON_SLUGS.REPORTS,
    name: 'Reports',
    version: '1.0.0',
    description:
      'Workspace reporting hub with KPIs drawn from your active addons',
    price: 0,
  },
];

export async function seedAddonCatalog(
  tx: Prisma.TransactionClient,
): Promise<void> {
  const addonBySlug = new Map<string, string>();

  for (const seed of ADDON_CATALOG_SEEDS) {
    const marketing = getAddonMarketing(seed.slug);
    const existing = await tx.addon.findUnique({ where: { slug: seed.slug } });
    const existingMetadata =
      existing?.metadata &&
      typeof existing.metadata === 'object' &&
      !Array.isArray(existing.metadata)
        ? (existing.metadata as Record<string, unknown>)
        : {};

    const isCore = Boolean(seed.isCore);
    const trialDays = isCore
      ? 0
      : (seed.trialDays ?? (seed.price > 0 ? ADDON_TRIAL_DAYS : 0));
    const billing = {
      interval: 'month',
      trialDays,
      annualDiscountType: 'rate',
      annualDiscount: 0,
    };

    if (!existing) {
      const addon = await tx.addon.create({
        data: {
          slug: seed.slug,
          name: seed.name,
          version: seed.version,
          description: seed.description,
          price: seed.price,
          isCore,
          metadata: {
            longDescription: marketing.longDescription,
            businessBenefits: marketing.businessBenefits,
            billing,
          },
        },
      });
      addonBySlug.set(seed.slug, addon.id);
      continue;
    }

    // Recover rows that were force-bundled as core/free. Otherwise keep admin price
    // and billing, while isCore always follows the seed (code-defined core list).
    const existingBilling =
      typeof existingMetadata['billing'] === 'object' &&
      existingMetadata['billing'] &&
      !Array.isArray(existingMetadata['billing'])
        ? (existingMetadata['billing'] as Record<string, unknown>)
        : {};
    const recoveringFromBundled =
      existing.isCore && Number(existing.price) === 0 && !isCore;
    // Code-defined free addons always stay free (price 0, no trial).
    const syncAsFree = !isCore && seed.price <= 0;
    const nextPrice =
      recoveringFromBundled || syncAsFree ? seed.price : Number(existing.price);
    const nextBilling =
      recoveringFromBundled || syncAsFree
        ? billing
        : {
            interval: 'month',
            trialDays: billing.trialDays,
            annualDiscountType: 'rate',
            annualDiscount: 0,
            ...existingBilling,
          };

    const addon = await tx.addon.update({
      where: { slug: seed.slug },
      data: {
        name: seed.name,
        version: seed.version,
        description: seed.description,
        isCore,
        price: nextPrice,
        metadata: {
          ...existingMetadata,
          longDescription: marketing.longDescription,
          businessBenefits: marketing.businessBenefits,
          billing: nextBilling,
        },
      },
    });
    addonBySlug.set(seed.slug, addon.id);
  }

  for (const seed of ADDON_CATALOG_SEEDS) {
    const addonId = addonBySlug.get(seed.slug);
    if (!addonId) {
      continue;
    }

    await tx.addonDependency.deleteMany({ where: { addonId } });

    for (const dependencySlug of seed.dependencies ?? []) {
      const dependsOnId = addonBySlug.get(dependencySlug);
      if (!dependsOnId) {
        continue;
      }

      await tx.addonDependency.create({
        data: { addonId, dependsOnId },
      });
    }
  }
}
