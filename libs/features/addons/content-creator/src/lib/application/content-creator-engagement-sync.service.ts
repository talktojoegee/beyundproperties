import { Injectable, Logger } from '@nestjs/common';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import {
  CreatorTokenCryptoService,
  SocialProviderRegistry,
} from '../infrastructure/social-provider.registry';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';

@Injectable()
export class ContentCreatorEngagementSyncService {
  private readonly logger = new Logger(
    ContentCreatorEngagementSyncService.name,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly providers: SocialProviderRegistry,
    private readonly tokenCrypto: CreatorTokenCryptoService,
    private readonly audit: ContentCreatorAuditService,
  ) {}

  async syncTenant(tenantId: string, membershipId?: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const accounts = await this.prisma.creatorSocialAccount.findMany({
      where: {
        tenantId,
        deletedAt: null,
        status: 'connected',
      },
    });

    let imported = 0;
    for (const account of accounts) {
      imported += await this.syncAccount(tenantId, account.id, since);
    }

    if (imported > 0) {
      await this.audit.log({
        tenantId,
        membershipId,
        action: 'engagement_synced',
        resourceType: 'creator_engagement',
        details: { imported, accountCount: accounts.length },
      });
    }

    return { imported, accountCount: accounts.length };
  }

  async syncAllTenants(limit = 50) {
    const accounts = await this.prisma.creatorSocialAccount.findMany({
      where: { status: 'connected', deletedAt: null },
      select: { tenantId: true },
      distinct: ['tenantId'],
      take: limit,
    });

    let total = 0;
    for (const row of accounts) {
      try {
        const result = await this.syncTenant(row.tenantId);
        total += result.imported;
      } catch (error) {
        this.logger.error(
          `Engagement sync failed for tenant ${row.tenantId}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
    return total;
  }

  private async syncAccount(tenantId: string, accountId: string, since: Date) {
    const account = await this.prisma.creatorSocialAccount.findFirst({
      where: { id: accountId, tenantId, deletedAt: null, status: 'connected' },
    });
    if (!account?.accessTokenEnc) {
      return 0;
    }

    const provider = this.providers.get(
      account.platform as CreatorSocialPlatform,
    );
    if (!provider.capabilities.comments || !provider.fetchEngagement) {
      return 0;
    }

    const publishedTargets = await this.prisma.creatorPostTarget.findMany({
      where: {
        accountId,
        status: 'published',
        externalPostId: { not: null },
        publishedAt: { gte: since },
      },
      select: {
        postId: true,
        externalPostId: true,
      },
      take: 25,
      orderBy: { publishedAt: 'desc' },
    });

    const externalPostIds = publishedTargets
      .map((target) => target.externalPostId)
      .filter((id): id is string => Boolean(id));

    if (externalPostIds.length === 0) {
      return 0;
    }

    const accessToken = this.tokenCrypto.decrypt(account.accessTokenEnc);
    const accountMetadata =
      typeof account.metadata === 'object' &&
      account.metadata &&
      !Array.isArray(account.metadata)
        ? (account.metadata as Record<string, unknown>)
        : {};

    let items;
    try {
      items = await provider.fetchEngagement(
        accessToken,
        account.externalAccountId,
        { externalPostIds, since },
        accountMetadata,
      );
    } catch (error) {
      this.logger.warn(
        `Failed to fetch engagement for ${CREATOR_PLATFORM_LABELS[account.platform as CreatorSocialPlatform]} account ${account.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return 0;
    }

    let imported = 0;
    for (const item of items) {
      if (!item.message?.trim()) continue;

      const postId =
        publishedTargets.find(
          (target) => target.externalPostId === item.externalPostId,
        )?.postId ?? null;

      await this.prisma.creatorEngagementItem.upsert({
        where: {
          tenantId_accountId_externalId: {
            tenantId,
            accountId: account.id,
            externalId: item.externalId,
          },
        },
        create: {
          tenantId,
          accountId: account.id,
          platform: account.platform,
          postId,
          type: item.type,
          status: 'unread',
          externalId: item.externalId,
          externalPostId: item.externalPostId,
          parentExternalId: item.parentExternalId,
          authorName: item.authorName,
          authorUsername: item.authorUsername,
          authorExternalId: item.authorExternalId,
          authorAvatarUrl: item.authorAvatarUrl,
          message: item.message,
          externalCreatedAt: item.externalCreatedAt,
          metadata: (item.metadata ?? {}) as Prisma.InputJsonValue,
        },
        update: {
          message: item.message,
          authorName: item.authorName,
          authorUsername: item.authorUsername,
          syncedAt: new Date(),
          metadata: (item.metadata ?? {}) as Prisma.InputJsonValue,
        },
      });
      imported += 1;
    }

    await this.prisma.creatorSocialAccount.update({
      where: { id: account.id },
      data: { lastSyncedAt: new Date() },
    });

    return imported;
  }
}
