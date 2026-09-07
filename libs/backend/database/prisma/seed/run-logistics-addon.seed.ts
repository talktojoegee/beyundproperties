import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import {
  ADDON_SLUGS,
  ADDON_TRIAL_DAYS,
  getAddonMarketing,
} from '@saas/constants';

async function main() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  const marketing = getAddonMarketing(ADDON_SLUGS.LOGISTICS);

  try {
    await prisma.addon.upsert({
      where: { slug: ADDON_SLUGS.LOGISTICS },
      create: {
        slug: ADDON_SLUGS.LOGISTICS,
        name: 'Logistics & Parcel Management',
        version: '1.0.0',
        description:
          'Courier operations — shipments, tracking, riders, hubs, COD, and dispatch',
        price: 49,
        isCore: false,
        metadata: {
          longDescription: marketing.longDescription,
          businessBenefits: marketing.businessBenefits,
          billing: {
            interval: 'month',
            trialDays: ADDON_TRIAL_DAYS,
            annualDiscountType: 'rate',
            annualDiscount: 0,
          },
        },
      },
      update: {
        name: 'Logistics & Parcel Management',
        description:
          'Courier operations — shipments, tracking, riders, hubs, COD, and dispatch',
        price: 49,
        metadata: {
          longDescription: marketing.longDescription,
          businessBenefits: marketing.businessBenefits,
          billing: {
            interval: 'month',
            trialDays: ADDON_TRIAL_DAYS,
            annualDiscountType: 'rate',
            annualDiscount: 0,
          },
        },
      },
    });
    console.log('Logistics addon catalog entry upserted');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

void main();
