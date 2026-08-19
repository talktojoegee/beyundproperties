import { Injectable } from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';

export type AddonPeriodSourceValue =
  | 'trial'
  | 'checkout'
  | 'renew'
  | 'admin_extend'
  | 'admin_status';

export interface AddonPeriodActor {
  userId?: string | null;
  adminUserId?: string | null;
  email?: string | null;
  name?: string | null;
}

export interface RecordAddonPeriodInput {
  tenantId: string;
  tenantAddonId: string;
  addonSubscriptionId?: string | null;
  source: AddonPeriodSourceValue;
  startsAt: Date;
  endsAt?: Date | null;
  actor?: AddonPeriodActor | null;
  note?: string | null;
}

@Injectable()
export class AddonPeriodHistoryService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    input: RecordAddonPeriodInput,
    db: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    const duplicate = await db.addonSubscriptionPeriod.findFirst({
      where: {
        tenantAddonId: input.tenantAddonId,
        source: input.source,
        startsAt: input.startsAt,
        endsAt: input.endsAt ?? null,
      },
      select: { id: true },
    });

    if (duplicate) {
      return duplicate;
    }

    return db.addonSubscriptionPeriod.create({
      data: {
        tenantId: input.tenantId,
        tenantAddonId: input.tenantAddonId,
        addonSubscriptionId: input.addonSubscriptionId ?? null,
        source: input.source,
        startsAt: input.startsAt,
        endsAt: input.endsAt ?? null,
        renewedByUserId: input.actor?.userId ?? null,
        renewedByAdminUserId: input.actor?.adminUserId ?? null,
        renewedByEmail: input.actor?.email ?? null,
        renewedByName: input.actor?.name ?? null,
        note: input.note ?? null,
      },
    });
  }

  async listForAddon(tenantId: string, tenantAddonId: string) {
    return this.prisma.addonSubscriptionPeriod.findMany({
      where: { tenantId, tenantAddonId },
      orderBy: [{ startsAt: 'desc' }, { createdAt: 'desc' }],
    });
  }
}
