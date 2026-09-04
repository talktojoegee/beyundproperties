'use client';

import { useCreatorCalendar } from '@saas/hooks';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { Badge, Button, cn } from '@saas/ui';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import {
  isCreatorPlatform,
  SOCIAL_PLATFORM_ACCENTS,
} from '../../../../components/content-creator/social-platform-ui';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const DAY_ACCENTS = [
  'from-rose-400 to-pink-500',
  'from-amber-400 to-orange-500',
  'from-violet-400 to-purple-500',
  'from-emerald-400 to-teal-500',
  'from-sky-400 to-blue-500',
  'from-indigo-400 to-violet-500',
  'from-fuchsia-400 to-pink-500',
] as const;

const STATUS_STYLES: Record<
  string,
  {
    tone: 'gray' | 'green' | 'blue' | 'red' | 'amber';
    icon: typeof CheckCircle2;
    border: string;
    bg: string;
    label: string;
  }
> = {
  published: {
    tone: 'green',
    icon: CheckCircle2,
    border: 'border-l-emerald-500',
    bg: 'bg-emerald-50/80 dark:bg-emerald-950/30',
    label: 'Published',
  },
  scheduled: {
    tone: 'blue',
    icon: Clock,
    border: 'border-l-sky-500',
    bg: 'bg-sky-50/80 dark:bg-sky-950/30',
    label: 'Scheduled',
  },
  failed: {
    tone: 'red',
    icon: AlertCircle,
    border: 'border-l-rose-500',
    bg: 'bg-rose-50/80 dark:bg-rose-950/30',
    label: 'Failed',
  },
  publishing: {
    tone: 'amber',
    icon: Loader2,
    border: 'border-l-amber-500',
    bg: 'bg-amber-50/80 dark:bg-amber-950/30',
    label: 'Publishing',
  },
};

function startOfWeek(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function formatPostTime(item: {
  scheduledAt: string | null;
  publishedAt: string | null;
}): string {
  const when = item.scheduledAt ?? item.publishedAt;
  if (!when) return 'Draft activity';

  const time = new Date(when).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (item.scheduledAt && !item.publishedAt) {
    return `Scheduled ${time}`;
  }
  if (item.publishedAt) {
    return `Published ${time}`;
  }
  return time;
}

function PlatformChip({ platform }: { platform: string }) {
  if (!isCreatorPlatform(platform)) {
    return (
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        {platform}
      </span>
    );
  }

  const accent = SOCIAL_PLATFORM_ACCENTS[platform];
  const label = CREATOR_PLATFORM_LABELS[platform as CreatorSocialPlatform];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-sm',
        accent.bg,
        accent.text,
      )}
    >
      {label}
    </span>
  );
}

export default function ContentCalendarPage() {
  const [anchor, setAnchor] = useState(() => new Date());

  const range = useMemo(() => {
    const from = startOfWeek(anchor);
    const to = addDays(from, 7);
    to.setMilliseconds(-1);
    return { from, to };
  }, [anchor]);

  const { data, isLoading } = useCreatorCalendar({
    from: range.from.toISOString(),
    to: range.to.toISOString(),
  });

  const itemsByDay = useMemo(() => {
    const buckets = new Map<number, NonNullable<typeof data>['items']>();
    for (let i = 0; i < 7; i += 1) {
      buckets.set(i, []);
    }
    for (const item of data?.items ?? []) {
      const when = item.scheduledAt ?? item.publishedAt ?? item.updatedAt;
      const itemDate = new Date(when);
      for (let i = 0; i < 7; i += 1) {
        const dayDate = addDays(range.from, i);
        if (itemDate.toDateString() === dayDate.toDateString()) {
          buckets.get(i)?.push(item);
        }
      }
    }
    return buckets;
  }, [data?.items, range.from]);

  const weekStats = useMemo(() => {
    const items = data?.items ?? [];
    return {
      total: items.length,
      published: items.filter((i) => i.status === 'published').length,
      scheduled: items.filter((i) => i.status === 'scheduled').length,
      failed: items.filter((i) => i.status === 'failed').length,
    };
  }, [data?.items]);

  const weekLabel = `${range.from.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })} – ${addDays(range.from, 6).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })}`;

  const isCurrentWeek =
    startOfWeek(new Date()).toDateString() === range.from.toDateString();

  return (
    <ContentCreatorAddonGate
      title="Content calendar"
      description="Week view of scheduled, publishing, and published content."
      action={
        <div className="flex shrink-0 flex-nowrap items-center gap-2">
          <Button asChild className="whitespace-nowrap px-5">
            <Link
              href="/dashboard/content-creator/create"
              className="inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" />
              New post
            </Link>
          </Button>
          <Button asChild variant="outline" className="whitespace-nowrap">
            <Link
              href="/dashboard/content-creator/publish"
              className="whitespace-nowrap"
            >
              Publish queue
            </Link>
          </Button>
        </div>
      }
    >
      <div className="relative -mx-1 mb-6 overflow-hidden rounded-3xl p-1">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(99,102,241,0.18),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(236,72,153,0.14),_transparent_50%),radial-gradient(ellipse_at_center,_rgba(14,165,233,0.1),_transparent_55%)]"
        />
        <div className="relative space-y-5">
          <div className="overflow-hidden rounded-2xl border border-white/40 bg-white/55 shadow-lg shadow-indigo-500/5 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/45">
            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/25">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-brand-600 dark:text-brand-300">
                    Week of
                  </p>
                  <p className="text-lg font-semibold text-slate-900 dark:text-white">
                    {weekLabel}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-white/60 bg-white/50 backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/50"
                  onClick={() => setAnchor((current) => addDays(current, -7))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="sr-only sm:not-sr-only sm:ml-1">
                    Previous
                  </span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    'border-white/60 bg-white/50 backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/50',
                    isCurrentWeek &&
                      'border-brand-300/80 bg-brand-50/70 text-brand-700 dark:border-brand-700/60 dark:bg-brand-950/40 dark:text-brand-200',
                  )}
                  onClick={() => setAnchor(new Date())}
                >
                  Today
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-white/60 bg-white/50 backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/50"
                  onClick={() => setAnchor((current) => addDays(current, 7))}
                >
                  <span className="sr-only sm:not-sr-only sm:mr-1">Next</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {!isLoading && weekStats.total > 0 ? (
              <div className="flex flex-wrap gap-2 border-t border-white/40 px-5 py-3 dark:border-white/10">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/50 bg-white/60 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-300">
                  <Sparkles className="h-3.5 w-3.5 text-brand-500" />
                  {weekStats.total} post{weekStats.total === 1 ? '' : 's'} this
                  week
                </span>
                {weekStats.published > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {weekStats.published} published
                  </span>
                ) : null}
                {weekStats.scheduled > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-medium text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                    <Clock className="h-3.5 w-3.5" />
                    {weekStats.scheduled} scheduled
                  </span>
                ) : null}
                {weekStats.failed > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {weekStats.failed} failed
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="h-9 w-9 animate-spin text-brand-500" />
              <p className="mt-3 text-sm text-slate-500">
                Loading your calendar…
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
              {Array.from({ length: 7 }).map((_, index) => {
                const dayDate = addDays(range.from, index);
                const items = itemsByDay.get(index) ?? [];
                const isToday =
                  dayDate.toDateString() === new Date().toDateString();
                const accent = DAY_ACCENTS[index];

                return (
                  <div
                    key={index}
                    className={cn(
                      'flex min-h-[220px] flex-col overflow-hidden rounded-2xl border shadow-lg shadow-indigo-500/5 backdrop-blur-xl transition-shadow hover:shadow-xl',
                      'border-white/50 bg-white/45 dark:border-white/10 dark:bg-slate-900/40',
                      isToday
                        ? 'ring-2 ring-brand-400/40 ring-offset-2 ring-offset-transparent'
                        : '',
                    )}
                  >
                    <div
                      className={cn(
                        'relative px-4 pb-3 pt-4',
                        isToday
                          ? 'bg-gradient-to-br from-brand-500/15 via-white/20 to-transparent'
                          : 'bg-white/30 dark:bg-slate-800/20',
                      )}
                    >
                      <div
                        className={cn(
                          'absolute inset-x-0 top-0 h-1 bg-gradient-to-r',
                          accent,
                        )}
                      />
                      <div className="flex items-start justify-between">
                        <div>
                          <p
                            className={cn(
                              'text-xs font-semibold uppercase tracking-wider',
                              isToday
                                ? 'text-brand-600 dark:text-brand-300'
                                : 'text-slate-500',
                            )}
                          >
                            {DAY_NAMES[index]}
                          </p>
                          <p
                            className={cn(
                              'text-2xl font-bold tabular-nums',
                              isToday
                                ? 'text-brand-700 dark:text-brand-200'
                                : 'text-slate-900 dark:text-white',
                            )}
                          >
                            {dayDate.getDate()}
                          </p>
                        </div>
                        {isToday ? (
                          <span className="rounded-full bg-gradient-to-r from-brand-500 to-brand-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                            Today
                          </span>
                        ) : null}
                        {items.length > 0 ? (
                          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-slate-200/80 px-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
                            {items.length}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col gap-2 p-3 pt-1">
                      {items.length === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-white/60 bg-white/20 py-6 text-center backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/20">
                          <CalendarDays className="mb-2 h-5 w-5 text-slate-300 dark:text-slate-600" />
                          <p className="text-xs text-slate-400">No posts</p>
                        </div>
                      ) : (
                        items.map((item) => {
                          const style =
                            STATUS_STYLES[item.status] ??
                            STATUS_STYLES.scheduled;
                          const StatusIcon = style.icon;

                          return (
                            <article
                              key={item.id}
                              className={cn(
                                'group rounded-xl border border-l-4 border-white/50 bg-white/55 p-3 shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white/70 hover:shadow-md dark:border-white/10 dark:bg-slate-900/50 dark:hover:bg-slate-900/65',
                                style.border,
                              )}
                            >
                              <div className="mb-2 flex items-start justify-between gap-2">
                                <p className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 dark:text-white">
                                  {item.title ?? 'Untitled'}
                                </p>
                                <Badge
                                  tone={style.tone}
                                  className="shrink-0 gap-1 capitalize"
                                >
                                  <StatusIcon
                                    className={cn(
                                      'h-3 w-3',
                                      item.status === 'publishing' &&
                                        'animate-spin',
                                    )}
                                  />
                                  {style.label}
                                </Badge>
                              </div>

                              <div className="mb-2 flex flex-wrap gap-1">
                                {item.platforms.map((platform) => (
                                  <PlatformChip
                                    key={platform}
                                    platform={platform}
                                  />
                                ))}
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                  {formatPostTime(item)}
                                </p>
                                <Link
                                  href={`/dashboard/content-creator/library/${item.id}`}
                                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-brand-600 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-brand-100/80 dark:text-brand-300 dark:hover:bg-brand-950/50"
                                >
                                  <Pencil className="h-3 w-3" />
                                  Open
                                </Link>
                              </div>
                            </article>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!isLoading && (data?.items.length ?? 0) === 0 ? (
            <div className="overflow-hidden rounded-2xl border border-dashed border-white/60 bg-white/40 p-10 text-center shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/35">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/90 to-brand-700/90 text-white shadow-lg shadow-brand-600/20 backdrop-blur-sm">
                <CalendarDays className="h-7 w-7" />
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Your week is wide open
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                Create content and schedule a post to see it appear on your
                calendar.
              </p>
              <Button asChild className="mt-5 whitespace-nowrap px-5">
                <Link
                  href="/dashboard/content-creator/create"
                  className="inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  Create your first post
                </Link>
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </ContentCreatorAddonGate>
  );
}
