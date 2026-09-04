'use client';

import {
  useContentCreatorOverview,
  useContentCreatorSocialProviders,
  useCreatorAnalyticsOverview,
} from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  ColorStatCard,
  EmptyRow,
  Table,
  Td,
  Th,
  formatDisplayDateTime,
} from '@saas/ui';
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  ClipboardCheck,
  FileText,
  Link2,
  MessageCircle,
  Send,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../components/content-creator/content-creator-addon-gate';
import {
  DailyTrendChart,
  HorizontalBarList,
  PipelineChart,
  SuccessRateRing,
  TrendBadge,
} from '../../../components/content-creator/content-creator-dashboard-charts';

const ranges = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
] as const;

export default function ContentCreatorDashboardPage() {
  const [range, setRange] = useState<(typeof ranges)[number]['value']>('30d');
  const { data: overview, isLoading: overviewLoading } =
    useContentCreatorOverview(range);
  const { data: analytics, isLoading: analyticsLoading } =
    useCreatorAnalyticsOverview(range);
  const { data: providers } = useContentCreatorSocialProviders();

  const isLoading = overviewLoading || analyticsLoading;
  const configuredProviders =
    providers?.filter((provider) => provider.configured).length ?? 0;

  const platformBars = useMemo(
    () =>
      (analytics?.platforms ?? []).map((row) => ({
        label: row.label,
        value: row.engagement,
        hint: row.published > 0 ? `${row.published} published` : undefined,
      })),
    [analytics?.platforms],
  );

  const engagementTypeBars = useMemo(
    () =>
      (analytics?.engagementByType ?? []).map((item) => ({
        label: item.type,
        value: item.count,
      })),
    [analytics?.engagementByType],
  );

  const topPosts = analytics?.topPosts.slice(0, 5) ?? [];

  return (
    <ContentCreatorAddonGate
      title="Content Creator Suite"
      description="Create once. Adapt intelligently. Publish everywhere."
      action={
        <Button asChild className="min-w-[7.25rem] px-5">
          <Link href="/dashboard/content-creator/create">
            <Sparkles className="mr-2 h-4 w-4" />
            Create
          </Link>
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {ranges.map((item) => (
          <Button
            key={item.value}
            size="sm"
            variant={range === item.value ? 'default' : 'outline'}
            onClick={() => setRange(item.value)}
          >
            {item.label}
          </Button>
        ))}
        {!isLoading && analytics?.summary ? (
          <TrendBadge value={analytics.summary.engagementGrowth} />
        ) : null}
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <ColorStatCard
          label="Connected accounts"
          value={
            isLoading ? '—' : String(overview?.metrics.connectedAccounts ?? 0)
          }
          hint={`${configuredProviders} provider${configuredProviders === 1 ? '' : 's'} configured`}
          color="brand"
          icon={<Link2 className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Scheduled"
          value={
            isLoading ? '—' : String(overview?.metrics.scheduledPosts ?? 0)
          }
          hint="Queued to publish"
          color="blue"
          icon={<CalendarClock className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Drafts"
          value={isLoading ? '—' : String(overview?.metrics.drafts ?? 0)}
          hint="Ready to refine"
          color="violet"
          icon={<FileText className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Published"
          value={
            isLoading
              ? '—'
              : String(
                  analytics?.summary.postsPublished ??
                    overview?.metrics.postsPublished ??
                    0,
                )
          }
          hint="In selected period"
          color="emerald"
          icon={<Send className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Engagement"
          value={
            isLoading
              ? '—'
              : String(
                  analytics?.summary.totalEngagement ??
                    overview?.metrics.engagement ??
                    0,
                )
          }
          hint={
            analytics?.summary
              ? `${analytics.summary.replyRate ?? 0}% reply rate`
              : 'In selected period'
          }
          color="amber"
          icon={<MessageCircle className="h-5 w-5" />}
        />
      </div>

      {(overview?.metrics.pendingApprovals ?? 0) > 0 && (
        <Card className="mb-6 border-brand-200 bg-brand-50/60 dark:border-brand-900/40 dark:bg-brand-950/20">
          <CardBody className="flex items-start justify-between gap-3 py-4">
            <div className="flex items-start gap-3">
              <ClipboardCheck className="mt-0.5 h-5 w-5 text-brand-600" />
              <div>
                <p className="font-medium text-brand-900 dark:text-brand-100">
                  {overview?.metrics.pendingApprovals} post
                  {(overview?.metrics.pendingApprovals ?? 0) === 1
                    ? ''
                    : 's'}{' '}
                  awaiting approval
                </p>
                <p className="mt-1 text-sm text-brand-800/80 dark:text-brand-200/80">
                  Review the queue before publishing goes live.
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/content-creator/approvals">Review</Link>
            </Button>
          </CardBody>
        </Card>
      )}

      {(overview?.metrics.failedPosts ?? 0) > 0 && (
        <Card className="mb-6 border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20">
          <CardBody className="flex items-start justify-between gap-3 py-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600" />
              <div>
                <p className="font-medium text-amber-900 dark:text-amber-100">
                  {overview?.metrics.failedPosts} failed publication
                  {(overview?.metrics.failedPosts ?? 0) === 1 ? '' : 's'}
                </p>
                <p className="mt-1 text-sm text-amber-800/80 dark:text-amber-200/80">
                  Review failed posts in your calendar and retry when the
                  content is fixed.
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/content-creator/calendar">
                View calendar
              </Link>
            </Button>
          </CardBody>
        </Card>
      )}

      <div className="mb-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardBody>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Engagement trend
              </h3>
              <Link
                href="/dashboard/content-creator/analytics"
                className="text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                Full analytics
              </Link>
            </div>
            {isLoading ? (
              <p className="text-sm text-slate-500">Loading…</p>
            ) : (
              <DailyTrendChart data={analytics?.dailyTrend ?? []} />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="mb-4 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-brand-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Publish success
              </h3>
            </div>
            {isLoading ? (
              <p className="text-sm text-slate-500">Loading…</p>
            ) : (
              <SuccessRateRing
                rate={analytics?.summary.publishSuccessRate ?? null}
                published={analytics?.summary.postsPublished ?? 0}
                failed={analytics?.summary.postsFailed ?? 0}
              />
            )}
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardBody>
            <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
              Content pipeline
            </h3>
            {isLoading ? (
              <p className="text-sm text-slate-500">Loading…</p>
            ) : (
              <PipelineChart
                drafts={overview?.metrics.drafts ?? 0}
                scheduled={overview?.metrics.scheduledPosts ?? 0}
                published={
                  analytics?.summary.postsPublished ??
                  overview?.metrics.postsPublished ??
                  0
                }
                failed={
                  analytics?.summary.postsFailed ??
                  overview?.metrics.failedPosts ??
                  0
                }
              />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
              Engagement by type
            </h3>
            {isLoading ? (
              <p className="text-sm text-slate-500">Loading…</p>
            ) : (
              <HorizontalBarList
                items={engagementTypeBars}
                emptyMessage="Sync engagement from the inbox to populate type breakdowns."
              />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
              Platform engagement
            </h3>
            {isLoading ? (
              <p className="text-sm text-slate-500">Loading…</p>
            ) : (
              <HorizontalBarList
                items={platformBars}
                emptyMessage="No platform activity in this period."
              />
            )}
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardBody>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Top performing content
              </h3>
              <Link
                href="/dashboard/content-creator/library"
                className="text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                View library
              </Link>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Post</Th>
                  <Th>Platforms</Th>
                  <Th>Engagement</Th>
                  <Th>Published</Th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={4} message="Loading top posts…" />
                ) : topPosts.length === 0 ? (
                  <EmptyRow
                    colSpan={4}
                    message="Publish content and sync engagement to see top performers."
                  />
                ) : (
                  topPosts.map((post) => (
                    <tr key={post.id}>
                      <Td>
                        <Link
                          href={`/dashboard/content-creator/create?id=${post.id}`}
                          className="font-medium text-brand-600 hover:underline"
                        >
                          {post.title ?? 'Untitled'}
                        </Link>
                      </Td>
                      <Td>{post.platformLabels.join(', ') || '—'}</Td>
                      <Td>{post.engagementInPeriod ?? post.engagementCount}</Td>
                      <Td>
                        {post.publishedAt
                          ? formatDisplayDateTime(post.publishedAt)
                          : '—'}
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardBody>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Actionable insights
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {(
                analytics?.insights ??
                overview?.contentRecommendations ?? ['Loading insights…']
              ).map((insight) => (
                <li key={insight} className="flex gap-2">
                  <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              AI recommendations
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {(overview?.aiRecommendations ?? []).map((item) => (
                <li key={item} className="flex gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Upcoming posts
              </h3>
              <Link
                href="/dashboard/content-creator/calendar"
                className="text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                View calendar
              </Link>
            </div>
            {overviewLoading ? (
              <p className="text-sm text-slate-500">Loading…</p>
            ) : (overview?.upcomingPosts?.length ?? 0) === 0 ? (
              <p className="text-sm text-slate-500">
                No scheduled posts yet.{' '}
                <Link
                  href="/dashboard/content-creator/publish"
                  className="font-medium text-brand-600"
                >
                  Schedule your first post
                </Link>
                .
              </p>
            ) : (
              <ul className="space-y-3">
                {overview?.upcomingPosts?.map((post) => (
                  <li
                    key={post.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3 py-2 dark:border-slate-800"
                  >
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {post.title ?? 'Untitled post'}
                    </span>
                    <span className="text-xs text-slate-500">
                      {post.scheduledAt
                        ? new Date(post.scheduledAt).toLocaleString()
                        : '—'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Quick actions
              </h3>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button asChild variant="outline" className="justify-start">
                <Link href="/dashboard/content-creator/social-accounts/connect">
                  <Users className="mr-2 h-4 w-4" />
                  Connect account
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/dashboard/content-creator/create">
                  <Sparkles className="mr-2 h-4 w-4" />
                  Create with AI
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/dashboard/content-creator/settings?tab=brand-kit">
                  Configure brand kit
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/dashboard/content-creator/analytics">
                  View analytics
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/dashboard/content-creator/settings?tab=workspace">
                  Workspace settings
                </Link>
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </ContentCreatorAddonGate>
  );
}
