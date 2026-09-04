'use client';

import { Badge, cn } from '@saas/ui';
import { useMemo } from 'react';

export function TrendBadge({ value }: { value: number }) {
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

export function DailyTrendChart({
  data,
  className,
}: {
  data: Array<{ date: string; count: number }>;
  className?: string;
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
    <div className={cn('flex h-40 items-end gap-1', className)}>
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

export function HorizontalBarList({
  items,
  emptyMessage = 'No data in this period.',
}: {
  items: Array<{ label: string; value: number; hint?: string }>;
  emptyMessage?: string;
}) {
  const max = useMemo(
    () => Math.max(1, ...items.map((item) => item.value)),
    [items],
  );

  if (items.length === 0) {
    return <p className="text-sm text-slate-500">{emptyMessage}</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-slate-700 dark:text-slate-300">
              {item.label}
            </span>
            <span className="font-medium tabular-nums">
              {item.value}
              {item.hint ? (
                <span className="ml-1 text-xs font-normal text-slate-500">
                  {item.hint}
                </span>
              ) : null}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-brand-500"
              style={{ width: `${(item.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PipelineChart({
  drafts,
  scheduled,
  published,
  failed,
}: {
  drafts: number;
  scheduled: number;
  published: number;
  failed: number;
}) {
  const segments = [
    { label: 'Drafts', value: drafts, color: 'bg-violet-500' },
    { label: 'Scheduled', value: scheduled, color: 'bg-blue-500' },
    { label: 'Published', value: published, color: 'bg-emerald-500' },
    { label: 'Failed', value: failed, color: 'bg-amber-500' },
  ];
  const total = Math.max(1, drafts + scheduled + published + failed);

  return (
    <div className="space-y-4">
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        {segments.map((segment) =>
          segment.value > 0 ? (
            <div
              key={segment.label}
              className={cn(segment.color, 'transition-all')}
              style={{ width: `${(segment.value / total) * 100}%` }}
              title={`${segment.label}: ${segment.value}`}
            />
          ) : null,
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center gap-2 text-sm">
            <span
              className={cn('h-2.5 w-2.5 shrink-0 rounded-full', segment.color)}
            />
            <span className="text-slate-600 dark:text-slate-400">
              {segment.label}
            </span>
            <span className="ml-auto font-semibold tabular-nums text-slate-900 dark:text-white">
              {segment.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SuccessRateRing({
  rate,
  published,
  failed,
}: {
  rate: number | null;
  published: number;
  failed: number;
}) {
  const pct = rate ?? 0;
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex items-center gap-6">
      <div className="relative h-28 w-28 shrink-0">
        <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-slate-100 dark:text-slate-800"
          />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="text-emerald-500 transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {rate != null ? `${rate}%` : '—'}
          </span>
          <span className="text-[10px] uppercase tracking-wide text-slate-500">
            Success
          </span>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-600 dark:text-slate-400">Published</span>
          <span className="font-semibold tabular-nums text-emerald-600">
            {published}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-600 dark:text-slate-400">Failed</span>
          <span className="font-semibold tabular-nums text-amber-600">
            {failed}
          </span>
        </div>
      </div>
    </div>
  );
}
