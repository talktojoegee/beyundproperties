import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreatorSocialPlatform } from '@saas/constants';
import { PrismaService } from '@saas/database';
import type {
  CreateCreatorScheduleSlotInput,
  UpdateCreatorScheduleSlotInput,
} from '@saas/validation';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import { ContentCreatorSettingsService } from './content-creator-settings.service';

function parseTimeLocal(timeLocal: string): { hours: number; minutes: number } {
  const [hours, minutes] = timeLocal.split(':').map(Number);
  return { hours: hours ?? 0, minutes: minutes ?? 0 };
}

@Injectable()
export class ContentCreatorScheduleSlotService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly settings: ContentCreatorSettingsService,
  ) {}

  async list(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const slots = await this.prisma.creatorScheduleSlot.findMany({
      where: { tenantId },
      include: {
        account: {
          select: {
            id: true,
            platform: true,
            displayName: true,
            username: true,
          },
        },
      },
      orderBy: [
        { dayOfWeek: 'asc' },
        { sortOrder: 'asc' },
        { timeLocal: 'asc' },
      ],
    });
    return slots.map((slot) => this.mapSlot(slot));
  }

  async create(tenantId: string, input: CreateCreatorScheduleSlotInput) {
    await this.defaults.ensureTenantDefaults(tenantId);
    if (input.accountId) {
      await this.ensureAccount(tenantId, input.accountId);
    }

    const slot = await this.prisma.creatorScheduleSlot.create({
      data: {
        tenantId,
        platform: input.platform,
        accountId: input.accountId,
        label: input.label,
        dayOfWeek: input.dayOfWeek,
        timeLocal: input.timeLocal,
        timezone: input.timezone,
        isActive: input.isActive ?? true,
        sortOrder: input.sortOrder ?? 100,
      },
      include: {
        account: {
          select: {
            id: true,
            platform: true,
            displayName: true,
            username: true,
          },
        },
      },
    });
    return this.mapSlot(slot);
  }

  async update(
    tenantId: string,
    slotId: string,
    input: UpdateCreatorScheduleSlotInput,
  ) {
    await this.findSlotOrThrow(tenantId, slotId);
    if (input.accountId) {
      await this.ensureAccount(tenantId, input.accountId);
    }

    const slot = await this.prisma.creatorScheduleSlot.update({
      where: { id: slotId },
      data: {
        platform: input.platform,
        accountId: input.accountId,
        label: input.label,
        dayOfWeek: input.dayOfWeek,
        timeLocal: input.timeLocal,
        timezone: input.timezone,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      },
      include: {
        account: {
          select: {
            id: true,
            platform: true,
            displayName: true,
            username: true,
          },
        },
      },
    });
    return this.mapSlot(slot);
  }

  async remove(tenantId: string, slotId: string) {
    await this.findSlotOrThrow(tenantId, slotId);
    await this.prisma.creatorScheduleSlot.delete({ where: { id: slotId } });
    return { success: true };
  }

  async findNextAvailableSlot(
    tenantId: string,
    options?: {
      platform?: CreatorSocialPlatform;
      accountId?: string;
      after?: Date;
    },
  ) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const workspace = await this.settings.getSettings(tenantId);
    const timezone = workspace.timezone ?? 'Africa/Lagos';
    const after = options?.after ?? new Date();

    const slots = await this.prisma.creatorScheduleSlot.findMany({
      where: {
        tenantId,
        isActive: true,
        ...(options?.platform ? { platform: options.platform } : {}),
        ...(options?.accountId ? { accountId: options.accountId } : {}),
      },
      orderBy: [{ dayOfWeek: 'asc' }, { timeLocal: 'asc' }],
    });

    if (slots.length === 0) {
      const fallback = new Date(after.getTime() + 60 * 60 * 1000);
      return {
        scheduledAt: fallback,
        slot: null,
        timezone,
        source: 'fallback' as const,
      };
    }

    const candidates: Date[] = [];
    for (let dayOffset = 0; dayOffset < 14; dayOffset += 1) {
      const base = new Date(after);
      base.setDate(base.getDate() + dayOffset);
      const dayOfWeek = base.getDay();

      for (const slot of slots) {
        if (slot.dayOfWeek !== dayOfWeek) continue;
        const { hours, minutes } = parseTimeLocal(slot.timeLocal);
        const candidate = new Date(base);
        candidate.setHours(hours, minutes, 0, 0);
        if (candidate.getTime() > after.getTime()) {
          candidates.push(candidate);
        }
      }
    }

    candidates.sort((a, b) => a.getTime() - b.getTime());
    const scheduledAt =
      candidates[0] ?? new Date(after.getTime() + 24 * 60 * 60 * 1000);
    const matchedSlot = slots.find((slot) => {
      const { hours, minutes } = parseTimeLocal(slot.timeLocal);
      return (
        slot.dayOfWeek === scheduledAt.getDay() &&
        scheduledAt.getHours() === hours &&
        scheduledAt.getMinutes() === minutes
      );
    });

    return {
      scheduledAt,
      slot: matchedSlot ? this.mapSlot(matchedSlot) : null,
      timezone,
      source: matchedSlot ? ('slot' as const) : ('fallback' as const),
    };
  }

  private async findSlotOrThrow(tenantId: string, slotId: string) {
    const slot = await this.prisma.creatorScheduleSlot.findFirst({
      where: { id: slotId, tenantId },
    });
    if (!slot) {
      throw new NotFoundException('Schedule slot not found.');
    }
    return slot;
  }

  private async ensureAccount(tenantId: string, accountId: string) {
    const account = await this.prisma.creatorSocialAccount.findFirst({
      where: { id: accountId, tenantId, deletedAt: null },
    });
    if (!account) {
      throw new BadRequestException(
        'Invalid social account for schedule slot.',
      );
    }
  }

  private mapSlot(slot: {
    id: string;
    platform: CreatorSocialPlatform | null;
    accountId: string | null;
    label: string | null;
    dayOfWeek: number;
    timeLocal: string;
    timezone: string;
    isActive: boolean;
    sortOrder: number;
    account?: {
      id: string;
      platform: CreatorSocialPlatform;
      displayName: string | null;
      username: string | null;
    } | null;
  }) {
    return {
      id: slot.id,
      platform: slot.platform,
      accountId: slot.accountId,
      label: slot.label,
      dayOfWeek: slot.dayOfWeek,
      timeLocal: slot.timeLocal,
      timezone: slot.timezone,
      isActive: slot.isActive,
      sortOrder: slot.sortOrder,
      account: slot.account,
    };
  }
}
