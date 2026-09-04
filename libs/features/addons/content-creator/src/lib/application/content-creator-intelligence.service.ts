import { Injectable } from '@nestjs/common';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { PrismaService } from '@saas/database';
import { ContentCreatorAnalyticsService } from './content-creator-analytics.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type IntelligenceRecommendation = {
  type: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  actionLabel?: string;
  actionHref?: string;
};

@Injectable()
export class ContentCreatorIntelligenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly analytics: ContentCreatorAnalyticsService,
  ) {}

  async getInsights(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const [
      analyticsOverview,
      scheduleSlots,
      publishHours,
      contentGaps,
      brandKit,
      settings,
      recentPosts,
    ] = await Promise.all([
      this.analytics.getOverview(tenantId, '30d'),
      this.prisma.creatorScheduleSlot.findMany({
        where: { tenantId, isActive: true },
        orderBy: [{ dayOfWeek: 'asc' }, { sortOrder: 'asc' }],
      }),
      this.analyzePublishHours(tenantId),
      this.analyzeContentGaps(tenantId),
      this.prisma.creatorBrandKit.findFirst({
        where: { tenantId, isDefault: true },
      }),
      this.prisma.creatorSettings.findUnique({ where: { tenantId } }),
      this.prisma.creatorPost.count({
        where: {
          tenantId,
          deletedAt: null,
          createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        },
      }),
    ]);

    const recommendations: IntelligenceRecommendation[] = [];
    const weeklyTarget = 3;
    const postsPublished = analyticsOverview.summary.postsPublished;

    recommendations.push({
      type: 'scorecard',
      title: 'Content health score',
      description: this.buildHealthSummary({
        postsPublished,
        weeklyTarget,
        unread: analyticsOverview.summary.unreadEngagement,
        gaps: contentGaps.length,
        publishSuccessRate: analyticsOverview.summary.publishSuccessRate,
      }),
      priority: 'low',
      actionLabel: 'View analytics',
      actionHref: '/dashboard/content-creator/analytics',
    });

    if (postsPublished === 0) {
      recommendations.push({
        type: 'consistency',
        title: 'Start publishing consistently',
        description:
          'No posts were published in the last 30 days. Brands that post 2–3× per week see stronger recall and inbound leads.',
        priority: 'high',
        actionLabel: 'Create first post',
        actionHref: '/dashboard/content-creator/create',
      });
    } else if (postsPublished < weeklyTarget) {
      recommendations.push({
        type: 'consistency',
        title: 'Increase publishing cadence',
        description: `You published ${postsPublished} post${postsPublished === 1 ? '' : 's'} this month. Aim for ${weeklyTarget}+ to stay top-of-mind with your audience.`,
        priority: 'medium',
        actionLabel: 'Schedule content',
        actionHref: '/dashboard/content-creator/publish',
      });
    }

    if (analyticsOverview.summary.unreadEngagement > 0) {
      recommendations.push({
        type: 'engagement',
        title: 'Respond to unread engagement',
        description: `${analyticsOverview.summary.unreadEngagement} unread items need replies. Responding within 1 hour can materially improve reach and trust.`,
        priority: 'high',
        actionLabel: 'Open inbox',
        actionHref: '/dashboard/content-creator/engagement',
      });
    }

    if (!analyticsOverview.providerMetrics.synced) {
      recommendations.push({
        type: 'analytics',
        title: 'Sync provider analytics',
        description: analyticsOverview.providerMetrics.enabled
          ? 'SOCIAL_ANALYTICS is enabled but reach/impressions have not been synced yet. Run a sync to unlock performance benchmarks.'
          : 'Enable SOCIAL_ANALYTICS in Workspace settings, then sync to pull reach and impressions from connected platforms.',
        priority: 'medium',
        actionLabel: analyticsOverview.providerMetrics.enabled
          ? 'Sync analytics'
          : 'Open settings',
        actionHref: analyticsOverview.providerMetrics.enabled
          ? '/dashboard/content-creator/analytics'
          : '/dashboard/content-creator/settings?tab=workspace',
      });
    }

    if (scheduleSlots.length === 0) {
      recommendations.push({
        type: 'scheduling',
        title: 'Configure posting windows',
        description:
          'Define when your audience expects to hear from you. Consistent windows improve completion rates for your content calendar.',
        priority: 'medium',
        actionLabel: 'Add schedule slots',
        actionHref: '/dashboard/content-creator/settings?tab=workspace',
      });
    }

    if (!brandKit?.name || !this.brandKitComplete(brandKit)) {
      recommendations.push({
        type: 'brand',
        title: 'Strengthen your brand kit',
        description:
          'Complete voice, tone, and color rules so AI-generated posts sound on-brand across every channel.',
        priority: 'medium',
        actionLabel: 'Edit brand kit',
        actionHref: '/dashboard/content-creator/settings?tab=brand-kit',
      });
    }

    for (const gap of contentGaps) {
      recommendations.push({
        type: 'content_gap',
        title: `No recent content for ${gap.label}`,
        description: gap.description,
        priority: 'medium',
        actionLabel: `Create for ${gap.label}`,
        actionHref: `/dashboard/content-creator/create?platform=${gap.platform}`,
      });
    }

    if (publishHours.bestHour !== null && publishHours.bestCount > 0) {
      recommendations.push({
        type: 'timing',
        title: 'Best posting window detected',
        description: `Most engagement occurred around ${this.formatHour(publishHours.bestHour)}. Schedule high-intent posts near this window.`,
        priority: 'low',
        actionLabel: 'Open calendar',
        actionHref: '/dashboard/content-creator/calendar',
      });
    }

    const topPlatform = analyticsOverview.platforms[0];
    if (topPlatform && topPlatform.engagement > 0) {
      recommendations.push({
        type: 'platform',
        title: `${topPlatform.label} is your top platform`,
        description: `${topPlatform.engagement} engagement interactions — repurpose winning angles for underperforming channels.`,
        priority: 'low',
        actionLabel: 'Repurpose content',
        actionHref: '/dashboard/content-creator/create/repurpose',
      });
    }

    if (recentPosts === 0) {
      recommendations.push({
        type: 'pipeline',
        title: 'Build your content pipeline',
        description:
          'No drafts created recently. Use AI Writer or Content Ideas to fill your library before scheduling.',
        priority: 'medium',
        actionLabel: 'Generate ideas',
        actionHref: '/dashboard/content-creator/create/ideas',
      });
    }

    const priorityOrder = { high: 0, medium: 1, low: 2 };
    recommendations.sort(
      (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
    );

    return {
      generatedAt: new Date().toISOString(),
      summary: {
        postsPublished,
        unreadEngagement: analyticsOverview.summary.unreadEngagement,
        contentGaps: contentGaps.length,
        scheduleSlots: scheduleSlots.length,
        providerAnalyticsSynced: analyticsOverview.providerMetrics.synced,
        timezone: settings?.timezone ?? 'Africa/Lagos',
      },
      recommendations,
      postingWindows: scheduleSlots.map((slot) => ({
        id: slot.id,
        label: slot.label,
        platform: slot.platform,
        dayOfWeek: slot.dayOfWeek,
        dayLabel: DAY_LABELS[slot.dayOfWeek] ?? `Day ${slot.dayOfWeek}`,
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
          actionHref: `/dashboard/content-creator/create?id=${post.id}`,
        })),
      hookIdeas: this.buildHookIdeas(topPlatform?.label, contentGaps),
    };
  }

  private brandKitComplete(brandKit: {
    voice: unknown;
    colors: unknown;
  }): boolean {
    const voice =
      typeof brandKit.voice === 'object' && brandKit.voice
        ? (brandKit.voice as Record<string, unknown>)
        : {};
    const colors = Array.isArray(brandKit.colors) ? brandKit.colors : [];
    return Boolean(voice.tone) && colors.length > 0;
  }

  private buildHealthSummary(input: {
    postsPublished: number;
    weeklyTarget: number;
    unread: number;
    gaps: number;
    publishSuccessRate: number | null;
  }): string {
    const parts: string[] = [];
    parts.push(
      input.postsPublished >= input.weeklyTarget
        ? 'Publishing cadence is on track.'
        : 'Publishing cadence needs attention.',
    );
    if (input.unread > 0) {
      parts.push(`${input.unread} inbox item(s) awaiting response.`);
    }
    if (input.gaps > 0) {
      parts.push(`${input.gaps} connected platform(s) without recent posts.`);
    }
    if (input.publishSuccessRate !== null && input.publishSuccessRate < 90) {
      parts.push(`Publish success rate is ${input.publishSuccessRate}%.`);
    }
    return parts.join(' ');
  }

  private formatHour(hour: number): string {
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const normalized = hour % 12 || 12;
    return `${normalized}:00 ${suffix}`;
  }

  private buildHookIdeas(
    topPlatformLabel: string | undefined,
    gaps: Array<{ label: string; platform: string }>,
  ): string[] {
    const ideas: string[] = [
      'Share a customer win or testimonial with a clear CTA.',
      'Post a “behind the scenes” moment to humanize your brand.',
      'Turn your most-asked question into a short educational carousel.',
    ];

    if (topPlatformLabel) {
      ideas.unshift(
        `Repurpose your best ${topPlatformLabel} post for another channel this week.`,
      );
    }

    if (gaps[0]) {
      ideas.push(
        `Launch a re-introduction post on ${gaps[0].label} — your audience there hasn't heard from you recently.`,
      );
    }

    return ideas.slice(0, 5);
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
