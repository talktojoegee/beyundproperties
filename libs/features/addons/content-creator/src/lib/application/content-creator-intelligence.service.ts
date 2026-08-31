import { Injectable } from '@nestjs/common';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { PrismaService } from '@saas/database';
import { ContentCreatorAnalyticsService } from './content-creator-analytics.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';

@Injectable()
export class ContentCreatorIntelligenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly analytics: ContentCreatorAnalyticsService,
  ) {}

  async getInsights(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const [analyticsOverview, scheduleSlots, publishHours, contentGaps] =
      await Promise.all([
        this.analytics.getOverview(tenantId, '30d'),
        this.prisma.creatorScheduleSlot.findMany({
          where: { tenantId, isActive: true },
          orderBy: [{ dayOfWeek: 'asc' }, { sortOrder: 'asc' }],
        }),
        this.analyzePublishHours(tenantId),
        this.analyzeContentGaps(tenantId),
      ]);

    const recommendations: Array<{
      type: string;
      title: string;
      description: string;
      priority: 'high' | 'medium' | 'low';
    }> = [];

    if (analyticsOverview.summary.postsPublished === 0) {
      recommendations.push({
        type: 'consistency',
        title: 'Start publishing consistently',
        description:
          'No posts were published in the last 30 days. Schedule 2–3 posts per week to build audience momentum.',
        priority: 'high',
      });
    }

    if (analyticsOverview.summary.unreadEngagement > 0) {
      recommendations.push({
        type: 'engagement',
        title: 'Respond to unread engagement',
        description: `${analyticsOverview.summary.unreadEngagement} unread items need replies — fast responses improve reach.`,
        priority: 'high',
      });
    }

    if (scheduleSlots.length === 0) {
      recommendations.push({
        type: 'scheduling',
        title: 'Configure posting windows',
        description:
          'Add schedule slots in Settings to maintain a consistent publishing cadence.',
        priority: 'medium',
      });
    }

    for (const gap of contentGaps) {
      recommendations.push({
        type: 'content_gap',
        title: `No recent content for ${gap.label}`,
        description: gap.description,
        priority: 'medium',
      });
    }

    if (publishHours.bestHour !== null) {
      recommendations.push({
        type: 'timing',
        title: 'Best posting window detected',
        description: `Most engagement occurred around ${publishHours.bestHour}:00. Consider scheduling near this time.`,
        priority: 'low',
      });
    }

    const topPlatform = analyticsOverview.platforms[0];
    if (topPlatform && topPlatform.engagement > 0) {
      recommendations.push({
        type: 'platform',
        title: `${topPlatform.label} is your top platform`,
        description: `${topPlatform.engagement} engagement interactions — double down on content tailored for this channel.`,
        priority: 'low',
      });
    }

    return {
      recommendations,
      postingWindows: scheduleSlots.map((slot) => ({
        id: slot.id,
        label: slot.label,
        platform: slot.platform,
        dayOfWeek: slot.dayOfWeek,
        timeLocal: slot.timeLocal,
        timezone: slot.timezone,
      })),
      publishPatterns: publishHours,
      contentGaps,
      topTopics: analyticsOverview.topPosts
        .filter((post): post is NonNullable<typeof post> => post !== null)
        .slice(0, 5)
        .map((post) => ({
          id: post.id,
          title: post.title,
          engagementCount:
            'engagementInPeriod' in post && post.engagementInPeriod != null
              ? post.engagementInPeriod
              : post.engagementCount,
        })),
    };
  }

  private async analyzePublishHours(tenantId: string) {
    const from = new Date();
    from.setDate(from.getDate() - 30);

    const items = await this.prisma.creatorEngagementItem.findMany({
      where: { tenantId, externalCreatedAt: { gte: from } },
      select: { externalCreatedAt: true },
    });

    const hourCounts = new Array(24).fill(0);
    for (const item of items) {
      hourCounts[item.externalCreatedAt.getHours()] += 1;
    }

    let bestHour: number | null = null;
    let bestCount = 0;
    hourCounts.forEach((count, hour) => {
      if (count > bestCount) {
        bestCount = count;
        bestHour = hour;
      }
    });

    return {
      bestHour,
      bestCount,
      hourlyDistribution: hourCounts.map((count, hour) => ({ hour, count })),
    };
  }

  private async analyzeContentGaps(tenantId: string) {
    const from = new Date();
    from.setDate(from.getDate() - 30);

    const publishedPlatforms = await this.prisma.creatorPostTarget.groupBy({
      by: ['platform'],
      where: {
        status: 'published',
        publishedAt: { gte: from },
        post: { tenantId, deletedAt: null },
      },
      _count: { _all: true },
    });

    const publishedSet = new Set(publishedPlatforms.map((row) => row.platform));

    const connected = await this.prisma.creatorSocialAccount.findMany({
      where: { tenantId, status: 'connected', deletedAt: null },
      select: { platform: true },
    });

    const connectedPlatforms = [...new Set(connected.map((a) => a.platform))];
    const gaps: Array<{
      platform: string;
      label: string;
      description: string;
    }> = [];

    for (const platform of connectedPlatforms) {
      if (!publishedSet.has(platform)) {
        gaps.push({
          platform,
          label:
            CREATOR_PLATFORM_LABELS[platform as CreatorSocialPlatform] ??
            platform,
          description: `Connected but no posts published in the last 30 days.`,
        });
      }
    }

    return gaps;
  }
}
