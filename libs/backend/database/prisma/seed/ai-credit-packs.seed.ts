import { Prisma } from '../../src/generated/prisma/client';

type SeedClient = Parameters<
  Parameters<
    import('../../src/generated/prisma/client').PrismaClient['$transaction']
  >[0]
>[0];

const PACK_SEEDS = [
  {
    name: 'Starter',
    description: 'Try AI features with a small top-up',
    credits: 100,
    price: 2000,
    bonusCredits: 0,
    badge: null as string | null,
    sortOrder: 1,
  },
  {
    name: 'Growth',
    description: 'For regular content creation and chat',
    credits: 500,
    price: 8500,
    bonusCredits: 50,
    badge: null as string | null,
    sortOrder: 2,
  },
  {
    name: 'Pro',
    description: 'Best for teams using Studios weekly',
    credits: 1500,
    price: 22000,
    bonusCredits: 200,
    badge: 'Popular',
    sortOrder: 3,
  },
  {
    name: 'Business',
    description: 'High-volume image and video generation',
    credits: 5000,
    price: 65000,
    bonusCredits: 1000,
    badge: 'Best Value',
    sortOrder: 4,
  },
  {
    name: 'Enterprise',
    description: 'Maximum credits for power users and agencies',
    credits: 15000,
    price: 175000,
    bonusCredits: 4000,
    badge: 'Enterprise',
    sortOrder: 5,
  },
] as const;

const SEED_PACK_NAMES = new Set(PACK_SEEDS.map((pack) => pack.name));

export async function seedAiCreditPacks(tx: SeedClient) {
  await tx.aiCreditSettings.upsert({
    where: { id: 'global' },
    create: {
      id: 'global',
      creditsPerPrompt: new Prisma.Decimal(1),
      creditsPerToolCall: new Prisma.Decimal(0.5),
      freeMonthlyCredits: new Prisma.Decimal(50),
      lowBalanceThreshold: new Prisma.Decimal(10),
    },
    update: {},
  });

  for (const pack of PACK_SEEDS) {
    const existing = await tx.aiCreditPack.findFirst({
      where: { name: pack.name },
    });

    const data = {
      name: pack.name,
      description: pack.description,
      credits: new Prisma.Decimal(pack.credits),
      price: new Prisma.Decimal(pack.price),
      currency: 'NGN',
      bonusCredits: new Prisma.Decimal(pack.bonusCredits),
      badge: pack.badge,
      sortOrder: pack.sortOrder,
      isActive: true,
    };

    if (existing) {
      await tx.aiCreditPack.update({
        where: { id: existing.id },
        data,
      });
    } else {
      await tx.aiCreditPack.create({ data });
    }
  }

  const legacyPacks = await tx.aiCreditPack.findMany({
    where: { name: { notIn: [...SEED_PACK_NAMES] } },
    select: { id: true, name: true },
  });

  if (legacyPacks.length > 0) {
    await tx.aiCreditPack.updateMany({
      where: { id: { in: legacyPacks.map((pack) => pack.id) } },
      data: { isActive: false },
    });
    console.log(
      `[seed] AI credits: deactivated ${legacyPacks.length} legacy pack(s): ${legacyPacks.map((pack) => pack.name).join(', ')}`,
    );
  }

  console.log(
    `[seed] AI credits: global settings + ${PACK_SEEDS.length} credit packs.`,
  );
}
