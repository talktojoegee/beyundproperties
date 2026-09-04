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

export type CreatorEngagementSyncAccountResult = {
  accountId: string;
  platform: CreatorSocialPlatform;
  displayName: string | null;
  accountStatus: string;
  imported: number;
  publishedPostCount: number;
  commentsFetched?: number;
  error?: string;
  hint?: string;
};

export type CreatorEngagementSyncResult = {
  imported: number;
  accountCount: number;
  connectedAccountCount: number;
  accounts: CreatorEngagementSyncAccountResult[];
  newEngagementItemIds?: string[];
  automationRuns?: number;
};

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

  async syncTenant(
    tenantId: string,
    membershipId?: string,
  ): Promise<CreatorEngagementSyncResult> {
    await this.defaults.ensureTenantDefaults(tenantId);
    const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

    const accounts = await this.prisma.creatorSocialAccount.findMany({
      where: {
        tenantId,
        deletedAt: null,
      },
      orderBy: [{ platform: 'asc' }, { displayName: 'asc' }],
    });

    const accountResults: CreatorEngagementSyncAccountResult[] = [];
    let imported = 0;
    const newEngagementItemIds: string[] = [];

    for (const account of accounts) {
      const result = await this.syncAccount(tenantId, account, since);
      accountResults.push(result);
      imported += result.imported;
      if (result.newItemIds?.length) {
        newEngagementItemIds.push(...result.newItemIds);
      }
    }

    const connectedAccountCount = accounts.filter(
      (account) => account.status === 'connected',
    ).length;

    if (imported > 0) {
      await this.audit.log({
        tenantId,
        membershipId,
        action: 'engagement_synced',
        resourceType: 'creator_engagement',
        details: {
          imported,
          accountCount: connectedAccountCount,
        },
      });
    }

    const automationRuns = 0;

    return {
      imported,
      accountCount: accounts.length,
      connectedAccountCount,
      accounts: accountResults,
      newEngagementItemIds,
      automationRuns,
    };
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

  private async syncAccount(
    tenantId: string,
    account: {
      id: string;
      platform: CreatorSocialPlatform;
      displayName: string | null;
      status: string;
      accessTokenEnc: string | null;
      externalAccountId: string;
      metadata: unknown;
    },
    since: Date,
  ): Promise<CreatorEngagementSyncAccountResult & { newItemIds?: string[] }> {
    const baseResult: CreatorEngagementSyncAccountResult = {
      accountId: account.id,
      platform: account.platform,
      displayName: account.displayName,
      accountStatus: account.status,
      imported: 0,
      publishedPostCount: 0,
    };

    if (account.status !== 'connected') {
      return {
        ...baseResult,
        hint: 'Reconnect this account before comments can be synced.',
      };
    }

    if (!account.accessTokenEnc) {
      return {
        ...baseResult,
        hint: 'This account is missing an access token. Reconnect it.',
      };
    }

    const provider = this.providers.get(account.platform);
    if (!provider.capabilities.comments || !provider.fetchEngagement) {
      return {
        ...baseResult,
        hint: `${CREATOR_PLATFORM_LABELS[account.platform]} comment sync is not available yet.`,
      };
    }

    const publishedTargets = await this.prisma.creatorPostTarget.findMany({
      where: {
        accountId: account.id,
        status: 'published',
        externalPostId: { not: null },
        publishedAt: { gte: since },
      },
      select: {
        postId: true,
        externalPostId: true,
      },
      take: 50,
      orderBy: { publishedAt: 'desc' },
    });

    const externalPostIds = publishedTargets
      .map((target) => target.externalPostId)
      .filter((id): id is string => Boolean(id));

    if (externalPostIds.length === 0) {
      return {
        ...baseResult,
        hint: 'No posts published through Content Creator were found in the last 90 days. Comments only sync for posts published from this workspace.',
      };
    }

    const accessToken = this.tokenCrypto.decrypt(account.accessTokenEnc);
    let accountMetadata =
      typeof account.metadata === 'object' &&
      account.metadata &&
      !Array.isArray(account.metadata)
        ? (account.metadata as Record<string, unknown>)
        : {};

    if (provider.refreshPageCredentials) {
      try {
        const refreshed = await provider.refreshPageCredentials(
          accessToken,
          account.externalAccountId,
          accountMetadata,
        );
        accountMetadata = refreshed.metadata ?? {
          ...accountMetadata,
          pageAccessToken: refreshed.pageAccessToken,
        };
        await this.prisma.creatorSocialAccount.update({
          where: { id: account.id },
          data: { metadata: accountMetadata as Prisma.InputJsonValue },
        });
      } catch (error) {
        this.logger.warn(
          `Page token refresh failed for account ${account.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    let items;
    try {
      items = await provider.fetchEngagement(
        accessToken,
        account.externalAccountId,
        { externalPostIds, since },
        accountMetadata,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Engagement sync failed.';
      this.logger.warn(
        `Failed to fetch engagement for ${CREATOR_PLATFORM_LABELS[account.platform]} account ${account.id}: ${message}`,
      );
      return {
        ...baseResult,
        publishedPostCount: externalPostIds.length,
        error: message,
        hint: engagementPermissionHint(account.platform, message),
      };
    }

    let imported = 0;
    const newItemIds: string[] = [];
    const commentsFetched = items.length;

    for (const item of items) {
      if (!item.message?.trim()) continue;

      const postId =
        publishedTargets.find(
          (target) => target.externalPostId === item.externalPostId,
        )?.postId ?? null;

      const existing = await this.prisma.creatorEngagementItem.findUnique({
        where: {
          tenantId_accountId_externalId: {
            tenantId,
            accountId: account.id,
            externalId: item.externalId,
          },
        },
        select: { id: true },
      });

      const saved = await this.prisma.creatorEngagementItem.upsert({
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
      if (!existing) {
        newItemIds.push(saved.id);
      }
    }

    await this.prisma.creatorSocialAccount.update({
      where: { id: account.id },
      data: { lastSyncedAt: new Date() },
    });

    return {
      ...baseResult,
      imported,
      publishedPostCount: externalPostIds.length,
      commentsFetched,
      newItemIds,
      hint:
        imported === 0
          ? commentsFetched > 0
            ? 'Comments were found on Facebook but none had text content to import.'
            : 'Sync completed, but no comments were found on your published posts. Comment on a post published from Content Creator, then sync again.'
          : undefined,
    };
  }
}

function engagementPermissionHint(
  platform: CreatorSocialPlatform,
  message: string,
): string | undefined {
  const normalized = message.toLowerCase();

  if (platform === 'facebook') {
    if (normalized.includes('pages_read_user_content')) {
      return (
        'Meta requires pages_read_user_content to read comments. Add it in Meta App Review, ' +
        'set CREATOR_FACEBOOK_OAUTH_SCOPES=pages_show_list,pages_read_engagement,pages_read_user_content,pages_manage_posts,pages_manage_engagement, ' +
        'restart the API, then disconnect and reconnect Facebook.'
      );
    }

    if (
      normalized.includes('permission') ||
      normalized.includes('pages_read_engagement') ||
      normalized.includes('(#10)') ||
      normalized.includes('oauth')
    ) {
      return (
        'Reconnect Facebook with engagement scopes enabled (Meta App Review). ' +
        'Set CREATOR_FACEBOOK_OAUTH_SCOPES=pages_show_list,pages_read_engagement,pages_read_user_content,pages_manage_posts,pages_manage_engagement, ' +
        'restart the API, then reconnect.'
      );
    }
    return 'Ensure the post was published through Content Creator and that your Facebook Page connection is active.';
  }

  return undefined;
}
