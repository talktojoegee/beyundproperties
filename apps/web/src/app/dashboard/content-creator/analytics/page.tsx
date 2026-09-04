'use client';

import {
  useCreatorAnalyticsOverview,
  useSyncCreatorAnalytics,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  ColorStatCard,
  EmptyRow,
  Table,
  Td,
  Th,
  cn,
  formatDisplayDateTime,
} from '@saas/ui';
import {
  BarChart3,
  Eye,
  MessageCircle,
  RefreshCw,
  Send,
  TrendingUp,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

const ranges = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
] as const;

function TrendBadge({ value }: { value: number }) {
  if (value === 0) {
    return <Badge tone="gray">No change</Badge>;
  }
  const positive = value > 0;
  return (
    <Badge tone={positive ? 'green' : 'red'}>
      {positive ? '+' : ''}
      {value}% vs prior period
    </Badge>
  );
}

function DailyTrendChart({
  data,
}: {
  data: Array<{ date: string; count: number }>;
}) {
  const max = useMemo(
    () => Math.max(1, ...data.map((item) => item.count)),
    [data],
  );

  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        No engagement data in this period.
      </p>
    );
  }

  return (
    <div className="flex h-40 items-end gap-1">
      {data.map((item) => (
        <div
          key={item.date}
          className="group flex flex-1 flex-col items-center gap-1"
        >
          <div
            className="w-full rounded-t bg-brand-500/80 transition group-hover:bg-brand-500"
            style={{ height: `${Math.max(4, (item.count / max) * 100)}%` }}
            title={`${item.date}: ${item.count}`}
          />
          <span className="hidden text-[10px] text-slate-400 sm:block">
            {item.date.slice(5)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const [range, setRange] = useState<(typeof ranges)[number]['value']>('30d');
  const { data, isLoading, refetch, isFetching } =
    useCreatorAnalyticsOverview(range);
  const syncAnalytics = useSyncCreatorAnalytics();

  const summary = data?.summary;
  const providerMetrics = data?.providerMetrics;
  const maxTypeCount = Math.max(
    1,
    ...(data?.engagementByType.map((item) => item.count) ?? [1]),
  );

  return (
    <ContentCreatorAddonGate
      title="Analytics"
      description="Cross-platform performance from your published content and engagement inbox."
      action={
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={syncAnalytics.isPending || !providerMetrics?.enabled}
            onClick={() => syncAnalytics.mutate()}
          >
            <RefreshCw
              className={cn(
                'mr-2 h-4 w-4',
                syncAnalytics.isPending && 'animate-spin',
              )}
            />
            Sync provider metrics
          </Button>
          <Button
            variant="outline"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw
              className={cn('mr-2 h-4 w-4', isFetching && 'animate-spin')}
            />
            Refresh
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/content-creator/engagement">
              <MessageCircle className="mr-2 h-4 w-4" />
              Engagement inbox
            </Link>
          </Button>
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap gap-2">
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
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Published"
          value={isLoading ? '—' : String(summary?.postsPublished ?? 0)}
          hint="Posts in period"
          color="emerald"
          icon={<Send className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Engagement"
          value={isLoading ? '—' : String(summary?.totalEngagement ?? 0)}
          hint={
            summary
              ? `${summary.repliedEngagement} replied`
              : 'Comments & interactions'
          }
          color="brand"
          icon={<MessageCircle className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Publish success"
          value={
            isLoading
              ? '—'
              : summary?.publishSuccessRate != null
                ? `${summary.publishSuccessRate}%`
                : '—'
          }
          hint={
            summary ? `${summary.postsFailed} failed` : 'Success rate in period'
          }
          color="blue"
          icon={<BarChart3 className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Connected accounts"
          value={isLoading ? '—' : String(summary?.connectedAccounts ?? 0)}
          hint={
            summary?.replyRate != null
              ? `${summary.replyRate}% reply rate`
              : 'Active social accounts'
          }
          color="violet"
          icon={<Users className="h-5 w-5" />}
        />
      </div>

      {!isLoading && data && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <TrendBadge value={data.summary.engagementGrowth} />
          {!providerMetrics?.enabled ? (
            <Badge tone="gray">
              Enable SOCIAL_ANALYTICS in Workspace settings to sync reach and
              impressions
            </Badge>
          ) : !providerMetrics.synced ? (
            <Badge tone="amber">
              SOCIAL_ANALYTICS enabled — click &quot;Sync provider metrics&quot;
              to pull reach/impressions from Facebook
            </Badge>
          ) : (
            <Badge tone="green">
              Provider metrics synced
              {providerMetrics.lastSyncedAt
                ? ` · ${new Date(providerMetrics.lastSyncedAt).toLocaleString()}`
                : ''}
            </Badge>
          )}
        </div>
      )}

      {providerMetrics?.enabled && providerMetrics.synced ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <ColorStatCard
            label="Reach"
            value={isLoading ? '—' : String(providerMetrics.reach)}
            hint="Unique accounts reached"
            color="brand"
            icon={<Users className="h-5 w-5" />}
          />
          <ColorStatCard
            label="Impressions"
            value={isLoading ? '—' : String(providerMetrics.impressions)}
            hint="Total post views"
            color="violet"
            icon={<Eye className="h-5 w-5" />}
          />
          <ColorStatCard
            label="Followers"
            value={isLoading ? '—' : String(providerMetrics.followers)}
            hint="Across connected pages"
            color="blue"
            icon={<TrendingUp className="h-5 w-5" />}
          />
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardBody>
            <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
              Engagement trend
            </h3>
            {isLoading ? (
              <p className="text-sm text-slate-500">Loading…</p>
            ) : (
              <DailyTrendChart data={data?.dailyTrend ?? []} />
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
            ) : (data?.engagementByType.length ?? 0) === 0 ? (
              <p className="text-sm text-slate-500">
                Sync engagement from the inbox to populate type breakdowns.
              </p>
            ) : (
              <ul className="space-y-3">
                {data?.engagementByType.map((item) => (
                  <li key={item.type}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="capitalize text-slate-700 dark:text-slate-300">
                        {item.type}
                      </span>
                      <span className="font-medium">{item.count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{
                          width: `${(item.count / maxTypeCount) * 100}%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardBody>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Platform breakdown
              </h3>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Platform</Th>
                  <Th>Published</Th>
                  <Th>Failed</Th>
                  <Th>Engagement</Th>
                  <Th>Success rate</Th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={5} message="Loading platform stats…" />
                ) : (data?.platforms.length ?? 0) === 0 ? (
                  <EmptyRow
                    colSpan={5}
                    message="No platform activity in this period."
                  />
                ) : (
                  data?.platforms.map((row) => (
                    <tr key={row.platform}>
                      <Td>{row.label}</Td>
                      <Td>{row.published}</Td>
                      <Td>{row.failed}</Td>
                      <Td>{row.engagement}</Td>
                      <Td>
                        {row.successRate != null ? `${row.successRate}%` : '—'}
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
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
                className="text-xs font-medium text-brand-600"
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
                ) : (data?.topPosts.length ?? 0) === 0 ? (
                  <EmptyRow
                    colSpan={4}
                    message="Publish content and sync engagement to see top performers."
                  />
                ) : (
                  data?.topPosts.map((post) => (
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

        <Card>
          <CardBody>
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
              Insights
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {(data?.insights ?? ['Loading insights…']).map((insight) => (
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
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Recent engagement
              </h3>
              <Link
                href="/dashboard/content-creator/engagement"
                className="text-xs font-medium text-brand-600"
              >
                Open inbox
              </Link>
            </div>
            {(data?.recentEngagement.length ?? 0) === 0 ? (
              <p className="text-sm text-slate-500">
                No engagement synced yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {data?.recentEngagement.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-slate-200/80 px-3 py-2 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="gray">{item.platformLabel}</Badge>
                      <span className="text-xs text-slate-500">
                        {formatDisplayDateTime(item.externalCreatedAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                      {item.message}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.authorName ?? item.authorUsername ?? 'Unknown'} ·{' '}
                      {item.type}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </ContentCreatorAddonGate>
  );
}
