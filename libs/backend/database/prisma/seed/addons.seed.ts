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

export const ADDON_CATALOG_SEEDS: AddonCatalogSeed[] = [
  {
    slug: ADDON_SLUGS.PROPERTIES,
    name: 'Properties',
    version: '1.0.0',
    description:
      'Portfolio management for buildings, units, owners, and property settings',
    price: 39,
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
    slug: ADDON_SLUGS.HR,
    name: 'HR',
    version: '1.0.0',
    description: 'Employee directory and department management',
    price: 0,
    isCore: true,
  },
  {
    slug: ADDON_SLUGS.WORKFLOW,
    name: 'Workflow & Approvals',
    version: '1.0.0',
    description:
      'Configurable multi-step approval workflows with audit trails and authorization limits',
    price: 29,
  },
  {
    slug: ADDON_SLUGS.PAYROLL,
    name: 'Payroll',
    version: '1.0.0',
    description: 'Payroll processing and payslip management',
    price: 49,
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
    slug: ADDON_SLUGS.MEDIA,
    name: 'Media',
    version: '1.0.0',
    description: 'Central file storage, folders, uploads, and sharing',
    price: 15,
  },
  {
    slug: ADDON_SLUGS.INSPECTION,
    name: 'Inspections',
    version: '1.0.0',
    description: 'Property inspection workflows and reports',
    price: 25,
    dependencies: [ADDON_SLUGS.PROPERTIES],
  },
  {
    slug: ADDON_SLUGS.AGENTS,
    name: 'Agents',
    version: '1.0.0',
    description: 'Field agent management and assignments',
    price: 35,
    dependencies: [ADDON_SLUGS.PROPERTIES],
  },
  {
    slug: ADDON_SLUGS.TENANCY,
    name: 'Tenancy & Occupancy',
    version: '1.0.0',
    description:
      'Tenant registration, leases, occupancy, renewals, and rent reminders',
    price: 29,
    trialDays: 0,
    dependencies: [ADDON_SLUGS.PROPERTIES],
  },
  {
    slug: ADDON_SLUGS.OWNERSHIP,
    name: 'Ownership & Allocation',
    version: '1.0.0',
    description:
      'Owners directory, ownership records, allocation requests, and transfers',
    price: 29,
    trialDays: 0,
    dependencies: [ADDON_SLUGS.PROPERTIES],
  },
  {
    slug: ADDON_SLUGS.RENT_COLLECTION,
    name: 'Rent Collection',
    version: '1.0.0',
    description: 'Rent invoicing and payment tracking',
    price: 39,
    dependencies: [ADDON_SLUGS.CRM],
  },
  {
    slug: ADDON_SLUGS.VISITORS,
    name: 'Visitors',
    version: '1.0.0',
    description: 'Visitor check-in and access logs',
    price: 15,
  },
  {
    slug: ADDON_SLUGS.MEMO,
    name: 'Memo',
    version: '1.0.0',
    description:
      'Formal internal memos, circulars, and notices with acknowledgement tracking',
    price: 20,
  },
  {
    slug: ADDON_SLUGS.BULK_SMS,
    name: 'Bulk SMS',
    version: '1.0.0',
    description:
      'Send SMS reminders and announcements — NGN wallet, phone groups, scheduling, and delivery history',
    price: 0,
  },
  {
    slug: ADDON_SLUGS.CALENDAR,
    name: 'Calendar',
    version: '1.0.0',
    description: 'Shared calendars and scheduling',
    price: 0,
  },
  {
    slug: ADDON_SLUGS.LOGISTICS,
    name: 'Logistics & Parcel Management',
    version: '1.0.0',
    description:
      'Courier operations — shipments, tracking, riders, hubs, COD, and dispatch',
    price: 49,
  },
  {
    slug: ADDON_SLUGS.TASKS,
    name: 'Tasks',
    version: '1.0.0',
    description: 'Task management and assignments',
    price: 15,
  },
  {
    slug: ADDON_SLUGS.PROJECTS,
    name: 'Projects',
    version: '1.0.0',
    description: 'Project planning, milestones, tasks, and team collaboration',
    price: 29,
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
    slug: ADDON_SLUGS.REPORTS,
    name: 'Reports',
    version: '1.0.0',
    description: 'Analytics and reporting dashboards',
    price: 25,
  },
  {
    slug: ADDON_SLUGS.AI_ASSISTANT,
    name: 'AI Assistant',
    version: '1.0.0',
    description: 'AI-powered insights and automation',
    price: 0,
  },
  {
    slug: ADDON_SLUGS.CONTENT_CREATOR,
    name: 'Content Creator Suite',
    version: '1.0.0',
    description:
      'AI-assisted content creation, multi-platform publishing, scheduling, engagement, and analytics',
    price: 0,
    dependencies: [ADDON_SLUGS.MEDIA],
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
    const trialDays = seed.isCore ? 0 : (seed.trialDays ?? ADDON_TRIAL_DAYS);
    const billing = {
      interval: 'month',
      trialDays,
      annualDiscountType: 'rate',
      annualDiscount: 0,
    };

    const addon = await tx.addon.upsert({
      where: { slug: seed.slug },
      create: {
        slug: seed.slug,
        name: seed.name,
        version: seed.version,
        description: seed.description,
        price: seed.price,
        isCore: seed.isCore ?? false,
        metadata: {
          longDescription: marketing.longDescription,
          businessBenefits: marketing.businessBenefits,
          billing,
        },
      },
      update: {
        name: seed.name,
        version: seed.version,
        description: seed.description,
        price: seed.price,
        isCore: seed.isCore ?? false,
        metadata: {
          ...existingMetadata,
          longDescription: marketing.longDescription,
          businessBenefits: marketing.businessBenefits,
          billing: {
            ...(typeof existingMetadata['billing'] === 'object' &&
            existingMetadata['billing'] &&
            !Array.isArray(existingMetadata['billing'])
              ? (existingMetadata['billing'] as Record<string, unknown>)
              : {}),
            ...billing,
          },
        },
      },
    });
    addonBySlug.set(seed.slug, addon.id);
  }

  for (const seed of ADDON_CATALOG_SEEDS) {
    if (!seed.dependencies?.length) {
      continue;
    }

    const addonId = addonBySlug.get(seed.slug);
    if (!addonId) {
      continue;
    }

    await tx.addonDependency.deleteMany({ where: { addonId } });

    for (const dependencySlug of seed.dependencies) {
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
