import { NIGERIA_INDUSTRIES } from '@saas/constants';
import { Prisma } from '../../src/generated/prisma/client';

export async function seedIndustries(prisma: Prisma.TransactionClient) {
  for (const industry of NIGERIA_INDUSTRIES) {
    await prisma.industry.upsert({
      where: { id: industry.id },
      create: {
        id: industry.id,
        name: industry.name,
        sortOrder: industry.sortOrder,
        isActive: true,
      },
      update: {
        name: industry.name,
        sortOrder: industry.sortOrder,
        isActive: true,
      },
    });
  }
}
