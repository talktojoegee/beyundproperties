import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { ContentCreatorAnalyticsService } from './content-creator-analytics.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import {
  CreatorDashboardRange,
  resolveCreatorRange,
} from './content-creator-range.util';

export type { CreatorDashboardRange };

@Injectable()
export class ContentCreatorDashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly analytics: ContentCreatorAnalyticsService,
  ) {}

  async getOverview(tenantId: string, range: CreatorDashboardRange = '30d') {
    await this.defaults.ensureTenantDefaults(tenantId);
    const { from, to } = resolveCreatorRange(range);

    const [
      connectedAccounts,
      drafts,
      scheduled,
      failed,
      published,
      upcoming,
      pendingApprovals,
      recentAudit,
      analyticsSupplement,
    ] = await Promise.all([
      this.prisma.creatorSocialAccount.count({
        where: { tenantId, status: 'connected', deletedAt: null },
      }),
      this.prisma.creatorPost.count({
        where: { tenantId, status: 'draft', deletedAt: null },
      }),
      this.prisma.creatorPost.count({
        where: { tenantId, status: 'scheduled', deletedAt: null },
      }),
      this.prisma.creatorPost.count({
        where: { tenantId, status: 'failed', deletedAt: null },
      }),
      this.prisma.creatorPost.count({
        where: {
          tenantId,
          status: 'published',
          deletedAt: null,
          publishedAt: { gte: from, lte: to },
        },
      }),
      this.prisma.creatorPost.findMany({
        where: {
          tenantId,
          status: 'scheduled',
          deletedAt: null,
          scheduledAt: { gte: new Date() },
        },
        orderBy: { scheduledAt: 'asc' },
        take: 5,
        select: {
          id: true,
          title: true,
          scheduledAt: true,
          status: true,
        },
      }),
      this.prisma.creatorPost.count({
        where: { tenantId, status: 'pending_review', deletedAt: null },
      }),
      this.prisma.creatorAuditLog.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      this.analytics.getDashboardSupplement(tenantId, range),
    ]);

    const insights: string[] = [];
    if (connectedAccounts === 0) {
      insights.push(
        'Connect your first social account to start publishing from one workspace.',
      );
    } else if (scheduled === 0 && drafts > 0) {
      insights.push(
        `You have ${drafts} draft${drafts === 1 ? '' : 's'} ready — schedule your next post to stay consistent.`,
      );
    } else if (scheduled > 0) {
      insights.push(
        `You have ${scheduled} scheduled post${scheduled === 1 ? '' : 's'} in your queue.`,
      );
    }

    if (failed > 0) {
      insights.push(
        `${failed} post${failed === 1 ? '' : 's'} failed to publish — review and retry when ready.`,
      );
    }

    if (analyticsSupplement.engagement > 0) {
      insights.push(
        `${analyticsSupplement.engagement} engagement interaction${analyticsSupplement.engagement === 1 ? '' : 's'} in this period.`,
      );
    }

    return {
      range,
      period: { from, to },
      metrics: {
        connectedAccounts,
        postsPublished: published,
        scheduledPosts: scheduled,
        drafts,
        failedPosts: failed,
        pendingApprovals,
        engagement: analyticsSupplement.engagement,
        reach: 0,
        impressions: 0,
        followers: 0,
        growth: 0,
      },
      upcomingPosts: upcoming,
      topPerformingContent: analyticsSupplement.topPerformingContent,
      contentRecommendations: insights,
      aiRecommendations: connectedAccounts
        ? [
            'Connect more platforms to unlock cross-platform content adaptation.',
            'Complete your brand kit so AI follows your voice consistently.',
          ]
        : ['Start onboarding to configure your brand voice and posting goals.'],
      automationActivity: [],
      recentEngagement: analyticsSupplement.recentEngagement,
      accountHealthSummary: {
        healthy: connectedAccounts,
        needsAttention: failed,
      },
      recentActivity: recentAudit.map((entry) => ({
        id: entry.id,
        action: entry.action,
        resourceType: entry.resourceType,
        resourceId: entry.resourceId,
        createdAt: entry.createdAt,
      })),
    };
  }
}
