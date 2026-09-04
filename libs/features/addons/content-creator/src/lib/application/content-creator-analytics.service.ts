import { Injectable } from '@nestjs/common';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { PrismaService } from '@saas/database';
import type {
  ListCreatorAnalyticsPostsInput,
  ListCreatorAnalyticsSchemaInput,
} from '@saas/validation';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import {
  CreatorDashboardRange,
  previousCreatorRange,
  resolveCreatorRange,
} from './content-creator-range.util';

@Injectable()
export class ContentCreatorAnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
  ) {}

  async getOverview(tenantId: string, range: CreatorDashboardRange = '30d') {
    await this.defaults.ensureTenantDefaults(tenantId);
    const { from, to } = resolveCreatorRange(range);
    const previous = previousCreatorRange(from, to);

    const [
      postsPublished,
      postsFailed,
      totalEngagement,
      previousEngagement,
      unreadEngagement,
      repliedEngagement,
      connectedAccounts,
      engagementByPlatform,
      engagementByType,
      publishByPlatform,
      topPosts,
      recentEngagement,
      settings,
    ] = await Promise.all([
      this.prisma.creatorPost.count({
        where: {
          tenantId,
          status: 'published',
          deletedAt: null,
          publishedAt: { gte: from, lte: to },
        },
      }),
      this.prisma.creatorPost.count({
        where: {
          tenantId,
          status: 'failed',
          deletedAt: null,
          updatedAt: { gte: from, lte: to },
        },
      }),
      this.prisma.creatorEngagementItem.count({
        where: {
          tenantId,
          externalCreatedAt: { gte: from, lte: to },
        },
      }),
      this.prisma.creatorEngagementItem.count({
        where: {
          tenantId,
          externalCreatedAt: { gte: previous.from, lte: previous.to },
        },
      }),
      this.prisma.creatorEngagementItem.count({
        where: { tenantId, status: 'unread' },
      }),
      this.prisma.creatorEngagementItem.count({
        where: {
          tenantId,
          status: 'replied',
          repliedAt: { gte: from, lte: to },
        },
      }),
      this.prisma.creatorSocialAccount.count({
        where: { tenantId, status: 'connected', deletedAt: null },
      }),
      this.prisma.creatorEngagementItem.groupBy({
        by: ['platform'],
        where: {
          tenantId,
          externalCreatedAt: { gte: from, lte: to },
        },
        _count: { _all: true },
      }),
      this.prisma.creatorEngagementItem.groupBy({
        by: ['type'],
        where: {
          tenantId,
          externalCreatedAt: { gte: from, lte: to },
        },
        _count: { _all: true },
      }),
      this.prisma.creatorPostTarget.groupBy({
        by: ['platform', 'status'],
        where: {
          post: { tenantId, deletedAt: null },
          updatedAt: { gte: from, lte: to },
          status: { in: ['published', 'failed'] },
        },
        _count: { _all: true },
      }),
      this.loadTopPosts(tenantId, from, to, 5),
      this.loadRecentEngagement(tenantId, 5),
      this.prisma.creatorSettings.findUnique({
        where: { tenantId },
        select: { featureFlags: true },
      }),
    ]);

    const publishAttempts = postsPublished + postsFailed;
    const publishSuccessRate =
      publishAttempts > 0
        ? Math.round((postsPublished / publishAttempts) * 100)
        : null;

    const engagementGrowth =
      previousEngagement > 0
        ? Math.round(
            ((totalEngagement - previousEngagement) / previousEngagement) * 100,
          )
        : totalEngagement > 0
          ? 100
          : 0;

    const replyRate =
      totalEngagement > 0
        ? Math.round((repliedEngagement / totalEngagement) * 100)
        : null;

    const featureFlags =
      typeof settings?.featureFlags === 'object' &&
      settings.featureFlags &&
      !Array.isArray(settings.featureFlags)
        ? (settings.featureFlags as Record<string, boolean>)
        : {};

    const socialAnalyticsEnabled = Boolean(featureFlags['SOCIAL_ANALYTICS']);

    const providerMetrics = await this.loadProviderMetrics(
      tenantId,
      from,
      to,
      socialAnalyticsEnabled,
    );

    const platformMap = new Map<
      string,
      { published: number; failed: number; engagement: number }
    >();

    for (const row of publishByPlatform) {
      const current = platformMap.get(row.platform) ?? {
        published: 0,
        failed: 0,
        engagement: 0,
      };
      if (row.status === 'published') {
        current.published = row._count._all;
      } else if (row.status === 'failed') {
        current.failed = row._count._all;
      }
      platformMap.set(row.platform, current);
    }

    for (const row of engagementByPlatform) {
      const current = platformMap.get(row.platform) ?? {
        published: 0,
        failed: 0,
        engagement: 0,
      };
      current.engagement = row._count._all;
      platformMap.set(row.platform, current);
    }

    const platforms = [...platformMap.entries()]
      .map(([platform, stats]) => ({
        platform,
        label:
          CREATOR_PLATFORM_LABELS[platform as CreatorSocialPlatform] ??
          platform,
        published: stats.published,
        failed: stats.failed,
        engagement: stats.engagement,
        successRate:
          stats.published + stats.failed > 0
            ? Math.round(
                (stats.published / (stats.published + stats.failed)) * 100,
              )
            : null,
      }))
      .sort((a, b) => b.engagement - a.engagement);

    const dailyTrend = await this.buildDailyTrend(tenantId, from, to);

    const insights = this.buildInsights({
      postsPublished,
      postsFailed,
      totalEngagement,
      unreadEngagement,
      connectedAccounts,
      publishSuccessRate,
    });

    return {
      range,
      period: { from, to },
      summary: {
        postsPublished,
        postsFailed,
        publishSuccessRate,
        totalEngagement,
        engagementGrowth,
        unreadEngagement,
        repliedEngagement,
        replyRate,
        connectedAccounts,
      },
      providerMetrics,
      platforms,
      engagementByType: engagementByType.map((row) => ({
        type: row.type,
        count: row._count._all,
      })),
      dailyTrend,
      topPosts,
      recentEngagement,
      insights,
    };
  }

  async getPosts(tenantId: string, query: ListCreatorAnalyticsPostsInput) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const { from, to } = resolveCreatorRange(query.range);
    const limit = query.limit ?? 10;

    const topPosts = await this.loadTopPosts(
      tenantId,
      from,
      to,
      limit,
      query.sort,
    );

    return { items: topPosts, range: query.range, period: { from, to } };
  }

  async getPlatforms(tenantId: string, query: ListCreatorAnalyticsSchemaInput) {
    const overview = await this.getOverview(tenantId, query.range);
    return {
      range: overview.range,
      period: overview.period,
      platforms: overview.platforms,
    };
  }

  async getDashboardSupplement(tenantId: string, range: CreatorDashboardRange) {
    const { from, to } = resolveCreatorRange(range);

    const [totalEngagement, topPosts, recentEngagement] = await Promise.all([
      this.prisma.creatorEngagementItem.count({
        where: {
          tenantId,
          externalCreatedAt: { gte: from, lte: to },
        },
      }),
      this.loadTopPosts(tenantId, from, to, 5),
      this.loadRecentEngagement(tenantId, 5),
    ]);

    return {
      engagement: totalEngagement,
      topPerformingContent: topPosts,
      recentEngagement,
    };
  }

  private async loadTopPosts(
    tenantId: string,
    from: Date,
    to: Date,
    limit: number,
    sort: 'engagement' | 'published' = 'engagement',
  ) {
    if (sort === 'published') {
      const posts = await this.prisma.creatorPost.findMany({
        where: {
          tenantId,
          status: 'published',
          deletedAt: null,
          publishedAt: { gte: from, lte: to },
        },
        orderBy: { publishedAt: 'desc' },
        take: limit,
        include: {
          targets: {
            select: {
              platform: true,
              status: true,
              publishedAt: true,
            },
          },
          _count: {
            select: { engagementItems: true },
          },
        },
      });

      return posts.map((post) => this.mapPostPerformance(post));
    }

    const grouped = await this.prisma.creatorEngagementItem.groupBy({
      by: ['postId'],
      where: {
        tenantId,
        postId: { not: null },
        externalCreatedAt: { gte: from, lte: to },
      },
      _count: { _all: true },
      orderBy: { _count: { postId: 'desc' } },
      take: limit,
    });

    const postIds = grouped
      .map((row) => row.postId)
      .filter((id): id is string => Boolean(id));

    if (postIds.length === 0) {
      return [];
    }

    const posts = await this.prisma.creatorPost.findMany({
      where: { tenantId, id: { in: postIds }, deletedAt: null },
      include: {
        targets: {
          select: {
            platform: true,
            status: true,
            publishedAt: true,
          },
        },
        _count: {
          select: { engagementItems: true },
        },
      },
    });

    const engagementMap = new Map(
      grouped.map((row) => [row.postId, row._count._all]),
    );

    return postIds
      .map((id) => {
        const post = posts.find((item) => item.id === id);
        if (!post) return null;
        return {
          ...this.mapPostPerformance(post),
          engagementInPeriod: engagementMap.get(id) ?? 0,
        };
      })
      .filter(Boolean);
  }

  private mapPostPerformance(post: {
    id: string;
    title: string | null;
    status: string;
    publishedAt: Date | null;
    targets: Array<{
      platform: string;
      status: string;
      publishedAt: Date | null;
    }>;
    _count: { engagementItems: number };
  }) {
    return {
      id: post.id,
      title: post.title,
      status: post.status,
      publishedAt: post.publishedAt,
      platforms: [...new Set(post.targets.map((target) => target.platform))],
      platformLabels: [
        ...new Set(
          post.targets.map(
            (target) =>
              CREATOR_PLATFORM_LABELS[
                target.platform as CreatorSocialPlatform
              ] ?? target.platform,
          ),
        ),
      ],
      engagementCount: post._count.engagementItems,
      targetsPublished: post.targets.filter(
        (target) => target.status === 'published',
      ).length,
      targetsFailed: post.targets.filter((target) => target.status === 'failed')
        .length,
    };
  }

  private async loadRecentEngagement(tenantId: string, limit: number) {
    const items = await this.prisma.creatorEngagementItem.findMany({
      where: { tenantId },
      orderBy: { externalCreatedAt: 'desc' },
      take: limit,
      include: {
        post: { select: { id: true, title: true } },
        account: {
          select: {
            platform: true,
            displayName: true,
            username: true,
          },
        },
      },
    });

    return items.map((item) => ({
      id: item.id,
      type: item.type,
      status: item.status,
      message: item.message.slice(0, 160),
      authorName: item.authorName,
      authorUsername: item.authorUsername,
      platform: item.platform,
      platformLabel:
        CREATOR_PLATFORM_LABELS[item.platform as CreatorSocialPlatform],
      externalCreatedAt: item.externalCreatedAt,
      post: item.post,
      account: item.account,
    }));
  }

  private async buildDailyTrend(tenantId: string, from: Date, to: Date) {
    const items = await this.prisma.creatorEngagementItem.findMany({
      where: {
        tenantId,
        externalCreatedAt: { gte: from, lte: to },
      },
      select: { externalCreatedAt: true },
    });

    const buckets = new Map<string, number>();
    const cursor = new Date(from);
    cursor.setHours(0, 0, 0, 0);
    const end = new Date(to);
    end.setHours(0, 0, 0, 0);

    while (cursor <= end) {
      buckets.set(cursor.toISOString().slice(0, 10), 0);
      cursor.setDate(cursor.getDate() + 1);
    }

    for (const item of items) {
      const key = item.externalCreatedAt.toISOString().slice(0, 10);
      if (buckets.has(key)) {
        buckets.set(key, (buckets.get(key) ?? 0) + 1);
      }
    }

    return [...buckets.entries()].map(([date, count]) => ({ date, count }));
  }

  private buildInsights(input: {
    postsPublished: number;
    postsFailed: number;
    totalEngagement: number;
    unreadEngagement: number;
    connectedAccounts: number;
    publishSuccessRate: number | null;
  }): string[] {
    const insights: string[] = [];

    if (input.connectedAccounts === 0) {
      insights.push(
        'Connect social accounts to start tracking publish and engagement performance.',
      );
    }

    if (input.postsPublished === 0 && input.connectedAccounts > 0) {
      insights.push(
        'No posts published in this period — consistency drives engagement growth.',
      );
    }

    if (input.postsFailed > 0) {
      insights.push(
        `${input.postsFailed} publication${input.postsFailed === 1 ? '' : 's'} failed — review failed targets to improve success rate.`,
      );
    }

    if (input.publishSuccessRate !== null && input.publishSuccessRate < 80) {
      insights.push(
        `Publish success rate is ${input.publishSuccessRate}% — check account health and reconnect expired tokens.`,
      );
    }

    if (input.unreadEngagement > 0) {
      insights.push(
        `${input.unreadEngagement} unread engagement item${input.unreadEngagement === 1 ? '' : 's'} — respond promptly to boost audience trust.`,
      );
    }

    if (input.totalEngagement > 0 && input.postsPublished > 0) {
      const avg = Math.round(input.totalEngagement / input.postsPublished);
      insights.push(
        `Average ${avg} engagement interaction${avg === 1 ? '' : 's'} per published post in this period.`,
      );
    }

    if (insights.length === 0) {
      insights.push(
        'Performance looks healthy — keep publishing and sync engagement to refresh metrics.',
      );
    }

    return insights;
  }

  private async loadProviderMetrics(
    tenantId: string,
    from: Date,
    to: Date,
    enabled: boolean,
  ) {
    if (!enabled) {
      return {
        reach: 0,
        impressions: 0,
        followers: 0,
        growth: 0,
        synced: false,
        enabled: false,
        lastSyncedAt: null as string | null,
      };
    }

    const targets = await this.prisma.creatorPostTarget.findMany({
      where: {
        status: 'published',
        publishedAt: { gte: from, lte: to },
        post: { tenantId, deletedAt: null },
      },
      select: { metrics: true },
    });

    let reach = 0;
    let impressions = 0;
    let syncedCount = 0;
    let lastSyncedAt: Date | null = null;

    for (const target of targets) {
      const metrics =
        typeof target.metrics === 'object' &&
        target.metrics &&
        !Array.isArray(target.metrics)
          ? (target.metrics as Record<string, unknown>)
          : null;
      if (!metrics?.syncedAt) continue;

      reach += Number(metrics.reach ?? 0);
      impressions += Number(metrics.impressions ?? 0);
      syncedCount += 1;

      const syncedAt = new Date(String(metrics.syncedAt));
      if (!lastSyncedAt || syncedAt > lastSyncedAt) {
        lastSyncedAt = syncedAt;
      }
    }

    const accounts = await this.prisma.creatorSocialAccount.findMany({
      where: { tenantId, status: 'connected', deletedAt: null },
      select: { metadata: true },
    });

    let followers = 0;
    for (const account of accounts) {
      const metadata =
        typeof account.metadata === 'object' &&
        account.metadata &&
        !Array.isArray(account.metadata)
          ? (account.metadata as Record<string, unknown>)
          : {};
      followers += Number(metadata.followers ?? metadata.fanCount ?? 0);
    }

    return {
      reach,
      impressions,
      followers,
      growth: 0,
      synced: syncedCount > 0,
      enabled: true,
      lastSyncedAt: lastSyncedAt?.toISOString() ?? null,
    };
  }
}
