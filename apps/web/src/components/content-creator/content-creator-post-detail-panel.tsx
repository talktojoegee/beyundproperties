'use client';

import {
  useCreatorAnalyticsOverview,
  useCreatorEngagement,
  useCreatorPost,
  useCreatorPublishStatus,
  useDeleteCreatorPost,
  useDuplicateCreatorPost,
} from '@saas/hooks';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import {
  Badge,
  Button,
  Card,
  CardBody,
  ColorStatCard,
  cn,
  formatDisplayDateTime,
} from '@saas/ui';
import {
  BarChart3,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  DailyTrendChart,
  HorizontalBarList,
  SuccessRateRing,
} from './content-creator-dashboard-charts';
import { ContentCreatorLibraryDetailHero } from './content-creator-library-detail-hero';
import {
  isCreatorPlatform,
  SOCIAL_PLATFORM_ACCENTS,
} from './social-platform-ui';
import { parseStudioMetadata } from './creator-asset-utils';

function studioLibraryHref(post: {
  contentType: string;
  metadata: unknown;
}): string {
  const studio = parseStudioMetadata(post.metadata);
  const domain = studio?.domain ?? post.contentType;
  if (domain === 'Image' || domain === 'image') {
    return '/dashboard/content-creator/studios/image';
  }
  if (domain === 'Video' || domain === 'video') {
    return '/dashboard/content-creator/studios/video';
  }
  if (domain === 'Audio' || domain === 'audio') {
    return '/dashboard/content-creator/studios/audio';
  }
  return studio
    ? '/dashboard/content-creator/studios'
    : '/dashboard/content-creator/library';
}

const ranges = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
] as const;

const tabs = [
  { id: 'performance', label: 'Performance', icon: TrendingUp },
  { id: 'distribution', label: 'Distribution', icon: Send },
  { id: 'engagement', label: 'Engagement', icon: MessageCircle },
] as const;

type TabId = (typeof tabs)[number]['id'];

function statusTone(
  status: string,
): 'gray' | 'green' | 'blue' | 'red' | 'amber' {
  switch (status) {
    case 'published':
      return 'green';
    case 'scheduled':
      return 'blue';
    case 'failed':
      return 'red';
    case 'pending_review':
      return 'amber';
    default:
      return 'gray';
  }
}

function PlatformBadge({ platform }: { platform: string }) {
  if (!isCreatorPlatform(platform)) {
    return <Badge tone="gray">{platform}</Badge>;
  }

  const accent = SOCIAL_PLATFORM_ACCENTS[platform];
  const label = CREATOR_PLATFORM_LABELS[platform as CreatorSocialPlatform];

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        accent.bg,
        accent.text,
      )}
    >
      {label}
    </span>
  );
}

export function ContentCreatorPostDetailPanel({ postId }: { postId: string }) {
  const [range, setRange] = useState<(typeof ranges)[number]['value']>('30d');
  const [activeTab, setActiveTab] = useState<TabId>('performance');

  const { data: post, isLoading: postLoading } = useCreatorPost(postId);
  const { data: publishStatus } = useCreatorPublishStatus(postId);
  const { data: analytics, isLoading: analyticsLoading } =
    useCreatorAnalyticsOverview(range);
  const { data: engagementData, isLoading: engagementLoading } =
    useCreatorEngagement({ limit: 100 });
  const duplicate = useDuplicateCreatorPost();
  const remove = useDeleteCreatorPost();

  const postAnalytics = useMemo(
    () => analytics?.topPosts.find((item) => item.id === postId),
    [analytics?.topPosts, postId],
  );

  const postEngagement = useMemo(
    () =>
      (engagementData?.items ?? []).filter((item) => item.post?.id === postId),
    [engagementData?.items, postId],
  );

  const engagementByType = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of postEngagement) {
      counts.set(item.type, (counts.get(item.type) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([type, count]) => ({
      label: type,
      value: count,
    }));
  }, [postEngagement]);

  const engagementTrend = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const item of postEngagement) {
      const date = item.externalCreatedAt.slice(0, 10);
      buckets.set(date, (buckets.get(date) ?? 0) + 1);
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));
  }, [postEngagement]);

  const platformPerformance = useMemo(() => {
    if (!post) return [];
    const counts = new Map<string, number>();
    for (const item of postEngagement) {
      counts.set(item.platform, (counts.get(item.platform) ?? 0) + 1);
    }
    for (const target of post.targets) {
      if (!counts.has(target.platform)) {
        counts.set(target.platform, 0);
      }
    }
    return Array.from(counts.entries()).map(([platform, value]) => ({
      label: isCreatorPlatform(platform)
        ? CREATOR_PLATFORM_LABELS[platform as CreatorSocialPlatform]
        : platform,
      value,
    }));
  }, [post, postEngagement]);

  const publishSummary = publishStatus?.summary ?? {
    total: post?.targets.length ?? 0,
    published:
      post?.targets.filter((t) => t.status === 'published').length ?? 0,
    failed: post?.targets.filter((t) => t.status === 'failed').length ?? 0,
    pending: 0,
  };

  const successRate =
    publishSummary.total > 0
      ? Math.round((publishSummary.published / publishSummary.total) * 100)
      : null;

  if (postLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="h-9 w-9 animate-spin text-brand-500" />
        <p className="mt-3 text-sm text-slate-500">Loading content details…</p>
      </div>
    );
  }

  if (!post) {
    return (
      <Card>
        <CardBody className="py-16 text-center">
          <p className="text-slate-600 dark:text-slate-400">
            This content could not be found.
          </p>
          <Button asChild className="mt-4" variant="outline">
            <Link href="/dashboard/content-creator/library">
              Back to content library
            </Link>
          </Button>
        </CardBody>
      </Card>
    );
  }

  const engagementCount =
    postAnalytics?.engagementCount ?? postEngagement.length;
  const returnHref = studioLibraryHref(post);

  const handleDelete = () => {
    if (window.confirm('Delete this content permanently?')) {
      remove.mutate(post.id, {
        onSuccess: () => {
          window.location.href = returnHref;
        },
      });
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <ContentCreatorLibraryDetailHero
        post={post}
        onDuplicate={() => duplicate.mutate(post.id)}
        duplicatePending={duplicate.isPending}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200/80 bg-white/80 p-1.5 shadow-sm backdrop-blur dark:border-white/10 dark:bg-slate-900/60">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white',
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {activeTab === 'performance' ? (
            <div className="flex flex-wrap gap-1.5">
              {ranges.map((item) => (
                <Button
                  key={item.value}
                  size="sm"
                  variant={range === item.value ? 'default' : 'outline'}
                  className="rounded-full"
                  onClick={() => setRange(item.value)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            disabled={remove.isPending}
            onClick={handleDelete}
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {activeTab === 'performance' ? (
        <PerformanceTab
          engagementCount={engagementCount}
          analyticsLoading={analyticsLoading}
          engagementLoading={engagementLoading}
          post={post}
          publishSummary={publishSummary}
          successRate={successRate}
          engagementTrend={engagementTrend}
          engagementByType={engagementByType}
          platformPerformance={platformPerformance}
          insights={analytics?.insights}
        />
      ) : null}

      {activeTab === 'distribution' ? <DistributionTab post={post} /> : null}

      {activeTab === 'engagement' ? (
        <EngagementTab
          postEngagement={postEngagement}
          engagementLoading={engagementLoading}
          engagementByType={engagementByType}
          platformPerformance={platformPerformance}
        />
      ) : null}
    </div>
  );
}

function SectionCard({
  title,
  description,
  icon,
  children,
  className,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        'overflow-hidden border-slate-200/80 shadow-sm dark:border-white/10',
        className,
      )}
    >
      <CardBody>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">
              {title}
            </h3>
            {description ? (
              <p className="mt-0.5 text-sm text-slate-500">{description}</p>
            ) : null}
          </div>
          {icon}
        </div>
        {children}
      </CardBody>
    </Card>
  );
}

function PerformanceTab({
  engagementCount,
  analyticsLoading,
  engagementLoading,
  post,
  publishSummary,
  successRate,
  engagementTrend,
  engagementByType,
  platformPerformance,
  insights,
}: {
  engagementCount: number;
  analyticsLoading: boolean;
  engagementLoading: boolean;
  post: NonNullable<ReturnType<typeof useCreatorPost>['data']>;
  publishSummary: {
    total: number;
    published: number;
    failed: number;
    pending: number;
  };
  successRate: number | null;
  engagementTrend: { date: string; count: number }[];
  engagementByType: { label: string; value: number }[];
  platformPerformance: { label: string; value: number }[];
  insights?: string[];
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Engagement"
          value={
            analyticsLoading || engagementLoading
              ? '—'
              : String(engagementCount)
          }
          hint="Comments & interactions"
          color="brand"
          icon={<MessageCircle className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Platforms"
          value={String(post.variants.length)}
          hint={`${post.targets.length} publish target${post.targets.length === 1 ? '' : 's'}`}
          color="violet"
          icon={<Send className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Published targets"
          value={String(publishSummary.published)}
          hint={`${publishSummary.failed} failed · ${publishSummary.pending} pending`}
          color="green"
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Content type"
          value={post.contentType}
          hint={post.scheduledAt ? 'Scheduled' : 'On-demand'}
          color="blue"
          icon={<Users className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          title="Engagement trend"
          description="Activity over the selected period"
          icon={<BarChart3 className="h-5 w-5 text-brand-500" />}
          className="xl:col-span-2"
        >
          <DailyTrendChart data={engagementTrend} className="h-52" />
        </SectionCard>

        <SectionCard
          title="Publish success"
          description="Target delivery across connected accounts"
        >
          <SuccessRateRing
            rate={successRate}
            published={publishSummary.published}
            failed={publishSummary.failed}
          />
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Engagement by type">
          <HorizontalBarList
            items={engagementByType}
            emptyMessage="No engagement recorded for this post yet."
          />
        </SectionCard>

        <SectionCard title="Platform breakdown">
          <HorizontalBarList
            items={platformPerformance}
            emptyMessage="No platform activity yet."
          />
        </SectionCard>
      </div>

      {insights?.length ? (
        <Card className="overflow-hidden border-brand-200/60 bg-gradient-to-br from-brand-50/80 via-white to-violet-50/50 dark:border-brand-900/40 dark:from-brand-950/30 dark:via-slate-950 dark:to-violet-950/20">
          <CardBody>
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/15">
                <Sparkles className="h-4 w-4 text-brand-600 dark:text-brand-300" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  AI insights
                </h3>
                <p className="text-sm text-slate-500">
                  Recommendations based on your content performance
                </p>
              </div>
            </div>
            <ul className="space-y-3">
              {insights.slice(0, 3).map((insight) => (
                <li
                  key={insight}
                  className="rounded-xl border border-brand-100/80 bg-white/60 px-4 py-3 text-sm text-slate-700 dark:border-brand-900/30 dark:bg-white/5 dark:text-slate-300"
                >
                  {insight}
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}

function DistributionTab({
  post,
}: {
  post: NonNullable<ReturnType<typeof useCreatorPost>['data']>;
}) {
  const [variantIndex, setVariantIndex] = useState(0);
  const variants = post.variants;
  const activeVariant = variants[variantIndex] ?? variants[0];

  useEffect(() => {
    if (variantIndex >= variants.length && variants.length > 0) {
      setVariantIndex(0);
    }
  }, [variantIndex, variants.length]);

  const goPrev = () => {
    setVariantIndex((current) =>
      variants.length === 0
        ? 0
        : (current - 1 + variants.length) % variants.length,
    );
  };

  const goNext = () => {
    setVariantIndex((current) =>
      variants.length === 0 ? 0 : (current + 1) % variants.length,
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <SectionCard
        title="Platform variants"
        description="Adapted copy for each social network"
        icon={<Eye className="h-4 w-4 text-slate-400" />}
      >
        {variants.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center dark:border-slate-800">
            <p className="text-sm text-slate-500">No variants yet.</p>
            <Button asChild size="sm" variant="outline" className="mt-4">
              <Link href={`/dashboard/content-creator/create?id=${post.id}`}>
                Create variants
              </Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                {variants.map((variant, index) => (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setVariantIndex(index)}
                    className={cn(
                      'rounded-full transition',
                      index === variantIndex
                        ? 'ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-slate-950'
                        : 'opacity-70 hover:opacity-100',
                    )}
                  >
                    <PlatformBadge platform={variant.platform} />
                  </button>
                ))}
              </div>
              {variants.length > 1 ? (
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 rounded-full p-0"
                    onClick={goPrev}
                    aria-label="Previous platform variant"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="min-w-[3.5rem] text-center text-xs font-medium text-slate-500">
                    {variantIndex + 1} / {variants.length}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 rounded-full p-0"
                    onClick={goNext}
                    aria-label="Next platform variant"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              ) : null}
            </div>

            {activeVariant ? (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-white/10 dark:bg-white/5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <PlatformBadge platform={activeVariant.platform} />
                  {activeVariant.contentScore != null ? (
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                      Score {activeVariant.contentScore}
                    </span>
                  ) : null}
                </div>
                {activeVariant.hook ? (
                  <p className="text-sm font-semibold text-brand-700 dark:text-brand-300">
                    {activeVariant.hook}
                  </p>
                ) : null}
                {activeVariant.caption ? (
                  <p className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {activeVariant.caption}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-slate-400">No caption yet.</p>
                )}
                {Array.isArray(activeVariant.hashtags) &&
                activeVariant.hashtags.length > 0 ? (
                  <p className="mt-3 text-xs font-medium text-violet-600 dark:text-violet-300">
                    {(activeVariant.hashtags as string[])
                      .map((tag) => `#${String(tag).replace(/^#/, '')}`)
                      .join(' ')}
                  </p>
                ) : null}
                {activeVariant.media?.length ? (
                  <p className="mt-3 text-xs text-slate-500">
                    {activeVariant.media.length} media item
                    {activeVariant.media.length === 1 ? '' : 's'} attached
                  </p>
                ) : (
                  <p className="mt-3 text-xs text-amber-600">
                    No media on this variant — image may not publish.
                  </p>
                )}
              </div>
            ) : null}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Publish targets"
        description="Connected accounts and delivery status"
        icon={<CalendarClock className="h-4 w-4 text-slate-400" />}
      >
        {post.targets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center dark:border-slate-800">
            <p className="text-sm text-slate-500">
              No accounts selected for publishing.
            </p>
            <Button asChild size="sm" className="mt-4">
              <Link href={`/dashboard/content-creator/create?id=${post.id}`}>
                <Send className="mr-2 h-4 w-4" />
                Open composer
              </Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {post.targets.map((target) => (
              <div
                key={target.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/60 px-4 py-3.5 dark:border-white/10 dark:bg-white/5"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {target.account.displayName ??
                      target.account.username ??
                      'Account'}
                  </p>
                  <div className="mt-1.5">
                    <PlatformBadge platform={target.platform} />
                  </div>
                  {target.errorMessage ? (
                    <p className="mt-2 max-w-sm text-xs leading-relaxed text-rose-600">
                      {target.errorMessage}
                    </p>
                  ) : null}
                </div>
                <Badge tone={statusTone(target.status)} className="capitalize">
                  {target.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function EngagementTab({
  postEngagement,
  engagementLoading,
  engagementByType,
  platformPerformance,
}: {
  postEngagement: Array<{
    id: string;
    type: string;
    platform: string;
    message: string;
    authorName?: string | null;
    authorUsername?: string | null;
    externalCreatedAt: string;
  }>;
  engagementLoading: boolean;
  engagementByType: { label: string; value: number }[];
  platformPerformance: { label: string; value: number }[];
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Engagement by type">
          <HorizontalBarList
            items={engagementByType}
            emptyMessage="No engagement recorded yet."
          />
        </SectionCard>
        <SectionCard title="Platform breakdown">
          <HorizontalBarList
            items={platformPerformance}
            emptyMessage="No platform activity yet."
          />
        </SectionCard>
      </div>

      <SectionCard
        title="Recent engagement"
        description="Comments and interactions linked to this post"
      >
        <div className="mb-4 flex justify-end">
          <Button asChild size="sm" variant="outline">
            <Link href="/dashboard/content-creator/engagement">Open inbox</Link>
          </Button>
        </div>

        {engagementLoading ? (
          <p className="text-sm text-slate-500">Loading engagement…</p>
        ) : postEngagement.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-14 text-center dark:border-slate-800">
            <MessageCircle className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">
              No engagement yet. Publish this content and sync your inbox to see
              comments here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {postEngagement.slice(0, 12).map((item) => (
              <li key={item.id} className="flex gap-3 py-4 first:pt-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-violet-100 text-xs font-bold text-brand-700 dark:from-brand-500/20 dark:to-violet-500/20 dark:text-brand-200">
                  {(item.authorName ?? item.authorUsername ?? '?')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {item.authorName ?? item.authorUsername ?? 'Unknown'}
                    </span>
                    <Badge tone="gray" className="capitalize">
                      {item.type}
                    </Badge>
                    <PlatformBadge platform={item.platform} />
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.message}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatDisplayDateTime(item.externalCreatedAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
