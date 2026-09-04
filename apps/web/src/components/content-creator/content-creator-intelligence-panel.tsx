'use client';

import { useCreatorIntelligence } from '@saas/hooks';
import { Badge, Button, Card, CardBody, cn } from '@saas/ui';
import {
  ArrowRight,
  CalendarClock,
  Lightbulb,
  Loader2,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { DailyTrendChart } from './content-creator-dashboard-charts';

function priorityTone(priority: string): 'red' | 'amber' | 'gray' {
  if (priority === 'high') return 'red';
  if (priority === 'medium') return 'amber';
  return 'gray';
}

export function ContentCreatorIntelligencePanel() {
  const { data, isLoading, refetch, isFetching } = useCreatorIntelligence();

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  const hourlyData =
    data?.publishPatterns.hourlyDistribution.map((item) => ({
      date: `${String(item.hour).padStart(2, '0')}:00`,
      count: item.count,
    })) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Marketing intelligence from your publishing, engagement, and account
          data — updated{' '}
          {data?.generatedAt
            ? new Date(data.generatedAt).toLocaleString()
            : 'recently'}
          .
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={isFetching}
          onClick={() => refetch()}
        >
          {isFetching ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <TrendingUp className="mr-2 h-4 w-4" />
          )}
          Refresh insights
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardBody className="py-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Published (30d)
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {data?.summary.postsPublished ?? 0}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Unread inbox
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600">
              {data?.summary.unreadEngagement ?? 0}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Content gaps
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {data?.summary.contentGaps ?? 0}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Posting windows
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {data?.summary.scheduleSlots ?? 0}
            </p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody>
          <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
            <Target className="h-4 w-4 text-brand-500" />
            Priority recommendations
          </h3>
          {(data?.recommendations.length ?? 0) === 0 ? (
            <p className="text-sm text-slate-500">No recommendations yet.</p>
          ) : (
            <ul className="space-y-3">
              {data?.recommendations.map((item) => (
                <li
                  key={`${item.type}-${item.title}`}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800"
                >
                  <div className="flex gap-3">
                    <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{item.title}</p>
                        <Badge tone={priorityTone(item.priority)}>
                          {item.priority}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  {item.actionHref && item.actionLabel ? (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                    >
                      <Link href={item.actionHref}>
                        {item.actionLabel}
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardBody>
            <h3 className="mb-4 font-semibold">Audience activity by hour</h3>
            {hourlyData.some((item) => item.count > 0) ? (
              <DailyTrendChart data={hourlyData} className="h-32" />
            ) : (
              <p className="text-sm text-slate-500">
                Sync engagement from your inbox to discover when your audience
                is most active.
              </p>
            )}
            {data?.publishPatterns.bestHour != null &&
            data.publishPatterns.bestCount > 0 ? (
              <p className="mt-3 text-sm text-brand-700 dark:text-brand-300">
                Peak window:{' '}
                <span className="font-medium">
                  {formatHour(data.publishPatterns.bestHour)}
                </span>{' '}
                ({data.publishPatterns.bestCount} interactions)
              </p>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="mb-3 flex items-center gap-2 font-semibold">
              <Sparkles className="h-4 w-4 text-violet-500" />
              Hook ideas for your next post
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {(data?.hookIdeas ?? []).map((idea) => (
                <li key={idea} className="flex gap-2">
                  <span className="text-brand-500">•</span>
                  <span>{idea}</span>
                </li>
              ))}
            </ul>
            <Button asChild className="mt-4" size="sm">
              <Link href="/dashboard/content-creator/create/ai-writer">
                Write with AI
              </Link>
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="mb-3 font-semibold">Content gaps</h3>
            {(data?.contentGaps.length ?? 0) === 0 ? (
              <p className="text-sm text-slate-500">
                All connected platforms have recent posts.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {data?.contentGaps.map((gap) => (
                  <li
                    key={gap.platform}
                    className="flex items-center justify-between rounded-lg bg-slate-50 p-3 dark:bg-slate-900"
                  >
                    <div>
                      <p className="font-medium">{gap.label}</p>
                      <p className="text-slate-500">{gap.description}</p>
                    </div>
                    <Link
                      href={`/dashboard/content-creator/create?platform=${gap.platform}`}
                      className="text-sm font-medium text-brand-600"
                    >
                      Create
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="mb-3 flex items-center gap-2 font-semibold">
              <CalendarClock className="h-4 w-4 text-blue-500" />
              Posting windows
            </h3>
            {(data?.postingWindows.length ?? 0) === 0 ? (
              <p className="text-sm text-slate-500">
                Add schedule slots in{' '}
                <Link
                  href="/dashboard/content-creator/settings?tab=workspace"
                  className="font-medium text-brand-600"
                >
                  Workspace settings
                </Link>
                .
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {data?.postingWindows.map((slot) => (
                  <li
                    key={slot.id}
                    className={cn(
                      'rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800',
                    )}
                  >
                    {slot.label ?? 'Slot'} — {slot.dayLabel ?? slot.dayOfWeek}{' '}
                    at {slot.timeLocal} ({slot.timezone})
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardBody>
            <h3 className="mb-3 font-semibold">Top performing topics</h3>
            {(data?.topTopics.length ?? 0) === 0 ? (
              <p className="text-sm text-slate-500">
                Publish content and sync engagement to surface winning topics.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {data?.topTopics.map((topic) => (
                  <li
                    key={topic.id}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <Link
                      href={
                        topic.actionHref ??
                        `/dashboard/content-creator/create?id=${topic.id}`
                      }
                      className="font-medium text-brand-600 hover:underline"
                    >
                      {topic.title ?? 'Untitled post'}
                    </Link>
                    <span className="tabular-nums text-slate-500">
                      {topic.engagementCount} engagement
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function formatHour(hour: number): string {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const normalized = hour % 12 || 12;
  return `${normalized}:00 ${suffix}`;
}
