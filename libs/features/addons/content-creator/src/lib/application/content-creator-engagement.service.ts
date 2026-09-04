import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import type {
  ListCreatorEngagementInput,
  ReplyCreatorEngagementInput,
  UpdateCreatorEngagementInput,
} from '@saas/validation';
import {
  CreatorTokenCryptoService,
  SocialProviderRegistry,
} from '../infrastructure/social-provider.registry';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorAutomationRunnerService } from './content-creator-automation-runner.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import { ContentCreatorEngagementSyncService } from './content-creator-engagement-sync.service';

@Injectable()
export class ContentCreatorEngagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly sync: ContentCreatorEngagementSyncService,
    private readonly automationRunner: ContentCreatorAutomationRunnerService,
    private readonly providers: SocialProviderRegistry,
    private readonly tokenCrypto: CreatorTokenCryptoService,
    private readonly audit: ContentCreatorAuditService,
  ) {}

  async getSummary(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const [unread, byPlatform, byType] = await Promise.all([
      this.prisma.creatorEngagementItem.count({
        where: { tenantId, status: 'unread' },
      }),
      this.prisma.creatorEngagementItem.groupBy({
        by: ['platform'],
        where: { tenantId, status: { in: ['unread', 'read'] } },
        _count: { _all: true },
      }),
      this.prisma.creatorEngagementItem.groupBy({
        by: ['type'],
        where: { tenantId, status: { in: ['unread', 'read'] } },
        _count: { _all: true },
      }),
    ]);

    return {
      unread,
      byPlatform: byPlatform.map((row) => ({
        platform: row.platform,
        label: CREATOR_PLATFORM_LABELS[row.platform as CreatorSocialPlatform],
        count: row._count._all,
      })),
      byType: byType.map((row) => ({
        type: row.type,
        count: row._count._all,
      })),
    };
  }

  async list(tenantId: string, query: ListCreatorEngagementInput) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = {
      tenantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.platform ? { platform: query.platform } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.accountId ? { accountId: query.accountId } : {}),
      ...(query.search
        ? {
            OR: [
              {
                message: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                authorName: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                authorUsername: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.creatorEngagementItem.findMany({
        where,
        include: {
          account: {
            select: {
              id: true,
              platform: true,
              displayName: true,
              username: true,
              profileImageUrl: true,
            },
          },
          post: {
            select: { id: true, title: true, status: true },
          },
        },
        orderBy: [{ status: 'asc' }, { externalCreatedAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.creatorEngagementItem.count({ where }),
    ]);

    return {
      items: items.map((item) => this.mapItem(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async updateStatus(
    tenantId: string,
    itemId: string,
    membershipId: string | undefined,
    input: UpdateCreatorEngagementInput,
  ) {
    const item = await this.findItemOrThrow(tenantId, itemId);
    const updated = await this.prisma.creatorEngagementItem.update({
      where: { id: item.id },
      data: {
        status: input.status,
        readAt:
          input.status === 'read' || input.status === 'archived'
            ? new Date()
            : item.readAt,
      },
      include: {
        account: {
          select: {
            id: true,
            platform: true,
            displayName: true,
            username: true,
            profileImageUrl: true,
          },
        },
        post: { select: { id: true, title: true, status: true } },
      },
    });

    if (input.status === 'read' || input.status === 'archived') {
      await this.audit.log({
        tenantId,
        membershipId,
        action: 'engagement_read',
        resourceType: 'creator_engagement',
        resourceId: item.id,
        details: { status: input.status },
      });
    }

    return this.mapItem(updated);
  }

  async reply(
    tenantId: string,
    itemId: string,
    membershipId: string | undefined,
    input: ReplyCreatorEngagementInput,
  ) {
    const item = await this.findItemOrThrow(tenantId, itemId);
    if (item.status === 'replied') {
      throw new BadRequestException('This item has already been replied to.');
    }

    const account = await this.prisma.creatorSocialAccount.findFirst({
      where: { id: item.accountId, tenantId, status: 'connected' },
    });
    if (!account?.accessTokenEnc) {
      throw new BadRequestException('Social account is disconnected.');
    }

    const provider = this.providers.get(item.platform as CreatorSocialPlatform);
    if (!provider.capabilities.comments || !provider.replyToEngagement) {
      throw new BadRequestException(
        `${CREATOR_PLATFORM_LABELS[item.platform as CreatorSocialPlatform]} does not support replies through the API yet.`,
      );
    }

    const accessToken = this.tokenCrypto.decrypt(account.accessTokenEnc);
    const accountMetadata =
      typeof account.metadata === 'object' &&
      account.metadata &&
      !Array.isArray(account.metadata)
        ? (account.metadata as Record<string, unknown>)
        : {};

    const result = await provider.replyToEngagement(
      accessToken,
      account.externalAccountId,
      item.externalId,
      input.message,
      accountMetadata,
    );

    const updated = await this.prisma.creatorEngagementItem.update({
      where: { id: item.id },
      data: {
        status: 'replied',
        replyMessage: input.message,
        repliedAt: new Date(),
        repliedByMembershipId: membershipId,
        metadata: {
          ...(typeof item.metadata === 'object' && item.metadata
            ? (item.metadata as Record<string, unknown>)
            : {}),
          externalReplyId: result.externalReplyId,
        } as Prisma.InputJsonValue,
      },
      include: {
        account: {
          select: {
            id: true,
            platform: true,
            displayName: true,
            username: true,
            profileImageUrl: true,
          },
        },
        post: { select: { id: true, title: true, status: true } },
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'engagement_replied',
      resourceType: 'creator_engagement',
      resourceId: item.id,
      details: { externalReplyId: result.externalReplyId },
    });

    return this.mapItem(updated);
  }

  async syncTenant(tenantId: string, membershipId?: string) {
    const result = await this.sync.syncTenant(tenantId, membershipId);

    if (result.newEngagementItemIds?.length) {
      const runs = await this.automationRunner.processNewEngagementItems(
        tenantId,
        membershipId,
        result.newEngagementItemIds,
      );
      return {
        ...result,
        automationRuns: runs.filter((run) => run.status === 'success').length,
      };
    }

    return result;
  }

  private async findItemOrThrow(tenantId: string, itemId: string) {
    const item = await this.prisma.creatorEngagementItem.findFirst({
      where: { id: itemId, tenantId },
    });
    if (!item) {
      throw new NotFoundException('Engagement item not found.');
    }
    return item;
  }

  private mapItem(item: {
    id: string;
    platform: string;
    type: string;
    status: string;
    message: string;
    replyMessage: string | null;
    authorName: string | null;
    authorUsername: string | null;
    authorAvatarUrl: string | null;
    externalPostId: string | null;
    externalCreatedAt: Date;
    readAt: Date | null;
    repliedAt: Date | null;
    post: { id: string; title: string | null; status: string } | null;
    account: {
      id: string;
      platform: string;
      displayName: string | null;
      username: string | null;
      profileImageUrl: string | null;
    };
  }) {
    return {
      id: item.id,
      platform: item.platform,
      type: item.type,
      status: item.status,
      message: item.message,
      replyMessage: item.replyMessage,
      authorName: item.authorName,
      authorUsername: item.authorUsername,
      authorAvatarUrl: item.authorAvatarUrl,
      externalPostId: item.externalPostId,
      externalCreatedAt: item.externalCreatedAt,
      readAt: item.readAt,
      repliedAt: item.repliedAt,
      post: item.post,
      account: item.account,
    };
  }
}
