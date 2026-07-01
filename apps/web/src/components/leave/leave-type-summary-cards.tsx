'use client';

import type { LeaveTypeSummaryDto } from '@saas/types';
import { cn } from '@saas/ui';

const CARD_ACCENTS = [
  'border-brand-200 bg-brand-50/90 dark:border-brand-500/20 dark:bg-brand-950/30',
  'border-emerald-200 bg-emerald-50/90 dark:border-emerald-500/20 dark:bg-emerald-950/30',
  'border-violet-200 bg-violet-50/90 dark:border-violet-500/20 dark:bg-violet-950/30',
  'border-amber-200 bg-amber-50/90 dark:border-amber-500/20 dark:bg-amber-950/30',
] as const;

const VALUE_ACCENTS = [
  'text-brand-700 dark:text-brand-300',
  'text-emerald-700 dark:text-emerald-300',
  'text-violet-700 dark:text-violet-300',
  'text-amber-700 dark:text-amber-300',
] as const;

export function LeaveTypeSummaryCards({
  summaries,
  isLoading,
}: {
  summaries: LeaveTypeSummaryDto[];
  isLoading?: boolean;
}) {
  const items = summaries.slice(0, 4);

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
          />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item, index) => (
        <div
          key={item.leaveType}
          className={cn(
            'rounded-2xl border p-4 shadow-sm',
            CARD_ACCENTS[index % CARD_ACCENTS.length],
          )}
        >
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Total {item.leaveType}
          </p>
          <p
            className={cn(
              'mt-2 text-3xl font-bold tabular-nums tracking-tight',
              VALUE_ACCENTS[index % VALUE_ACCENTS.length],
            )}
          >
            {String(item.totalRemaining).padStart(2, '0')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {item.totalAllocated} days allocated org-wide
          </p>
        </div>
      ))}
    </div>
  );
}
