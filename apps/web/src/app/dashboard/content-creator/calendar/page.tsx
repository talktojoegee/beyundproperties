'use client';

import { useCreatorCalendar } from '@saas/hooks';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { Badge, Button, Card, CardBody } from '@saas/ui';
import { CalendarDays, Loader2, Pencil } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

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
    case 'publishing':
      return 'amber';
    default:
      return 'gray';
  }
}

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

  const weekLabel = `${range.from.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })} – ${addDays(range.from, 6).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })}`;

  return (
    <ContentCreatorAddonGate
      title="Content calendar"
      description="Week view of scheduled, publishing, and published content."
      action={
        <Button asChild variant="outline">
          <Link href="/dashboard/content-creator/publish">Publish queue</Link>
        </Button>
      }
    >
      <Card className="mb-4">
        <CardBody className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <CalendarDays className="h-5 w-5 text-brand-500" />
            <span className="font-medium">{weekLabel}</span>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAnchor((current) => addDays(current, -7))}
            >
              Previous week
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAnchor(new Date())}
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAnchor((current) => addDays(current, 7))}
            >
              Next week
            </Button>
          </div>
        </CardBody>
      </Card>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
          {Array.from({ length: 7 }).map((_, index) => {
            const dayDate = addDays(range.from, index);
            const items = itemsByDay.get(index) ?? [];
            const isToday =
              dayDate.toDateString() === new Date().toDateString();

            return (
              <Card
                key={index}
                className={isToday ? 'ring-2 ring-brand-500/40' : undefined}
              >
                <CardBody className="space-y-3 p-4">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      {DAY_NAMES[index]}
                    </p>
                    <p className="text-lg font-semibold text-slate-900 dark:text-white">
                      {dayDate.getDate()}
                    </p>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-sm text-slate-400">No items</p>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                        >
                          <div className="mb-2 flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-slate-900 dark:text-white">
                              {item.title ?? 'Untitled'}
                            </p>
                            <Badge tone={statusTone(item.status)}>
                              {item.status}
                            </Badge>
                          </div>
                          <div className="mb-2 flex flex-wrap gap-1">
                            {item.platforms.map((platform) => (
                              <Badge key={platform} tone="brand">
                                {
                                  CREATOR_PLATFORM_LABELS[
                                    platform as CreatorSocialPlatform
                                  ]
                                }
                              </Badge>
                            ))}
                          </div>
                          <p className="mb-2 text-xs text-slate-500">
                            {item.scheduledAt
                              ? new Date(item.scheduledAt).toLocaleTimeString(
                                  [],
                                  {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  },
                                )
                              : item.publishedAt
                                ? `Published ${new Date(
                                    item.publishedAt,
                                  ).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}`
                                : 'Draft activity'}
                          </p>
                          <Button
                            asChild
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2"
                          >
                            <Link
                              href={`/dashboard/content-creator/create?id=${item.id}`}
                            >
                              <Pencil className="mr-1 h-3 w-3" />
                              Open
                            </Link>
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {!isLoading && (data?.items.length ?? 0) === 0 ? (
        <Card className="mt-4">
          <CardBody>
            <p className="text-center text-sm text-slate-500">
              Nothing scheduled this week. Create content and schedule a post to
              see it here.
            </p>
          </CardBody>
        </Card>
      ) : null}
    </ContentCreatorAddonGate>
  );
}
