import { Injectable, Logger } from '@nestjs/common';
import { CREATOR_FEATURE_FLAGS } from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import {
  CreatorTokenCryptoService,
  SocialProviderRegistry,
} from '../infrastructure/social-provider.registry';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import { ContentCreatorSettingsService } from './content-creator-settings.service';

export type CreatorAnalyticsSyncResult = {
  synced: number;
  failed: number;
  reach: number;
  impressions: number;
  followers: number;
  enabled: boolean;
  accounts: Array<{
    accountId: string;
    platform: string;
    synced: number;
    error?: string;
  }>;
};

type PostMetricJson = {
  impressions?: number;
  reach?: number;
  engagements?: number;
  syncedAt?: string;
};

@Injectable()
export class ContentCreatorAnalyticsSyncService {
  private readonly logger = new Logger(ContentCreatorAnalyticsSyncService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly settings: ContentCreatorSettingsService,
    private readonly providers: SocialProviderRegistry,
    private readonly tokenCrypto: CreatorTokenCryptoService,
    private readonly audit: ContentCreatorAuditService,
  ) {}

  async syncTenant(
    tenantId: string,
    membershipId?: string,
  ): Promise<CreatorAnalyticsSyncResult> {
    await this.defaults.ensureTenantDefaults(tenantId);
    const flags = await this.settings.getFeatureFlags(tenantId);
    const enabled = Boolean(flags[CREATOR_FEATURE_FLAGS.SOCIAL_ANALYTICS]);

    if (!enabled) {
      return {
        synced: 0,
        failed: 0,
        reach: 0,
        impressions: 0,
        followers: 0,
        enabled: false,
        accounts: [],
      };
    }

    const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const accounts = await this.prisma.creatorSocialAccount.findMany({
      where: { tenantId, status: 'connected', deletedAt: null },
    });

    let synced = 0;
    let failed = 0;
    let totalReach = 0;
    let totalImpressions = 0;
    let totalFollowers = 0;
    const accountResults: CreatorAnalyticsSyncResult['accounts'] = [];

    for (const account of accounts) {
      if (!account.accessTokenEnc) continue;

      const provider = this.providers.get(account.platform);
      if (!provider.fetchPostInsights) {
        accountResults.push({
          accountId: account.id,
          platform: account.platform,
          synced: 0,
          error: 'Provider analytics sync is not available yet.',
        });
        continue;
      }

      let accountMetadata =
        typeof account.metadata === 'object' &&
        account.metadata &&
        !Array.isArray(account.metadata)
          ? (account.metadata as Record<string, unknown>)
          : {};

      const accessToken = this.tokenCrypto.decrypt(account.accessTokenEnc);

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
            `Failed to refresh credentials for account ${account.id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }

      if (provider.fetchPageMetrics) {
        try {
          const pageMetrics = await provider.fetchPageMetrics(
            accessToken,
            account.externalAccountId,
            accountMetadata,
          );
          totalFollowers += pageMetrics.followers;
          accountMetadata = {
            ...accountMetadata,
            followers: pageMetrics.followers,
            fanCount: pageMetrics.fanCount,
            analyticsSyncedAt: new Date().toISOString(),
          };
          await this.prisma.creatorSocialAccount.update({
            where: { id: account.id },
            data: { metadata: accountMetadata as Prisma.InputJsonValue },
          });
        } catch (error) {
          this.logger.warn(
            `Page metrics failed for ${account.id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }

      const targets = await this.prisma.creatorPostTarget.findMany({
        where: {
          accountId: account.id,
          status: 'published',
          externalPostId: { not: null },
          publishedAt: { gte: since },
        },
        orderBy: { publishedAt: 'desc' },
        take: 25,
      });

      let accountSynced = 0;
      let accountError: string | undefined;

      for (const target of targets) {
        if (!target.externalPostId) continue;

        try {
          const insights = await provider.fetchPostInsights(
            accessToken,
            account.externalAccountId,
            target.externalPostId,
            accountMetadata,
          );

          const metrics: PostMetricJson = {
            impressions: insights.impressions,
            reach: insights.reach,
            engagements: insights.engagements,
            syncedAt: new Date().toISOString(),
          };

          await this.prisma.creatorPostTarget.update({
            where: { id: target.id },
            data: { metrics: metrics as Prisma.InputJsonValue },
          });

          totalReach += insights.reach;
          totalImpressions += insights.impressions;
          synced += 1;
          accountSynced += 1;
        } catch (error) {
          failed += 1;
          accountError =
            error instanceof Error ? error.message : 'Insights sync failed.';
        }
      }

      accountResults.push({
        accountId: account.id,
        platform: account.platform,
        synced: accountSynced,
        error: accountError,
      });
    }

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'analytics_synced',
      resourceType: 'creator_analytics',
      details: {
        synced,
        failed,
        reach: totalReach,
        impressions: totalImpressions,
        followers: totalFollowers,
      },
    });

    return {
      synced,
      failed,
      reach: totalReach,
      impressions: totalImpressions,
      followers: totalFollowers,
      enabled: true,
      accounts: accountResults,
    };
  }
}
