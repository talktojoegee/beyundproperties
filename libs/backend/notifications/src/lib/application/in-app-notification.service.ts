import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import type {
  InAppNotificationDto,
  InAppNotificationListDto,
} from '@saas/types';

export interface CreateInAppNotificationInput {
  tenantId: string;
  userId: string;
  membershipId?: string | null;
  category: string;
  type: string;
  title: string;
  body?: string | null;
  href?: string | null;
  addonSlug?: string | null;
  metadata?: Record<string, unknown> | null;
}

@Injectable()
export class InAppNotificationService {
  private readonly logger = new Logger(InAppNotificationService.name);

  constructor(private readonly prisma: PrismaService) {}

  async notify(input: CreateInAppNotificationInput): Promise<void> {
    try {
      await this.prisma.inAppNotification.create({
        data: {
          tenantId: input.tenantId,
          userId: input.userId,
          membershipId: input.membershipId ?? null,
          category: input.category.slice(0, 40),
          type: input.type.slice(0, 80),
          title: input.title.slice(0, 200),
          body: input.body?.slice(0, 500) ?? null,
          href: input.href?.slice(0, 500) ?? null,
          addonSlug: input.addonSlug?.slice(0, 80) ?? null,
          metadata: (input.metadata ?? undefined) as
            | Prisma.InputJsonValue
            | undefined,
        },
      });
    } catch (error) {
      this.logger.warn(
        `Failed to create in-app notification (${input.type}): ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
    }
  }

  async notifyMany(inputs: CreateInAppNotificationInput[]): Promise<void> {
    if (inputs.length === 0) return;
    await Promise.all(inputs.map((input) => this.notify(input)));
  }

  async notifyTenantMembers(
    tenantId: string,
    input: Omit<
      CreateInAppNotificationInput,
      'tenantId' | 'userId' | 'membershipId'
    >,
    options?: { excludeUserId?: string },
  ): Promise<void> {
    const members = await this.prisma.tenantMembership.findMany({
      where: {
        tenantId,
        status: 'active',
        deletedAt: null,
        ...(options?.excludeUserId
          ? { userId: { not: options.excludeUserId } }
          : {}),
      },
      select: { id: true, userId: true },
    });

    await this.notifyMany(
      members.map((member) => ({
        ...input,
        tenantId,
        userId: member.userId,
        membershipId: member.id,
      })),
    );
  }

  async listForUser(
    tenantId: string,
    userId: string,
    options?: { limit?: number; unreadOnly?: boolean },
  ): Promise<InAppNotificationListDto> {
    const limit = Math.min(Math.max(options?.limit ?? 30, 1), 100);
    const where = {
      tenantId,
      userId,
      ...(options?.unreadOnly ? { readAt: null } : {}),
    };

    const [items, unreadCount] = await Promise.all([
      this.prisma.inAppNotification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      this.prisma.inAppNotification.count({
        where: { tenantId, userId, readAt: null },
      }),
    ]);

    return {
      unreadCount,
      items: items.map((row) => this.toDto(row)),
    };
  }

  async unreadCount(tenantId: string, userId: string): Promise<number> {
    return this.prisma.inAppNotification.count({
      where: { tenantId, userId, readAt: null },
    });
  }

  async markRead(
    tenantId: string,
    userId: string,
    notificationId: string,
  ): Promise<InAppNotificationDto> {
    const existing = await this.prisma.inAppNotification.findFirst({
      where: { id: notificationId, tenantId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Notification not found');
    }
    if (existing.readAt) {
      return this.toDto(existing);
    }
    const updated = await this.prisma.inAppNotification.update({
      where: { id: existing.id },
      data: { readAt: new Date() },
    });
    return this.toDto(updated);
  }

  async markAllRead(
    tenantId: string,
    userId: string,
  ): Promise<{ updated: number }> {
    const result = await this.prisma.inAppNotification.updateMany({
      where: { tenantId, userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { updated: result.count };
  }

  private toDto(row: {
    id: string;
    tenantId: string;
    userId: string;
    membershipId: string | null;
    category: string;
    type: string;
    title: string;
    body: string | null;
    href: string | null;
    addonSlug: string | null;
    metadata: Prisma.JsonValue;
    readAt: Date | null;
    createdAt: Date;
  }): InAppNotificationDto {
    return {
      id: row.id,
      tenantId: row.tenantId,
      userId: row.userId,
      membershipId: row.membershipId,
      category: row.category,
      type: row.type,
      title: row.title,
      body: row.body,
      href: row.href,
      addonSlug: row.addonSlug,
      metadata:
        row.metadata &&
        typeof row.metadata === 'object' &&
        !Array.isArray(row.metadata)
          ? (row.metadata as Record<string, unknown>)
          : null,
      readAt: row.readAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
