'use client';

import type { LeaveBalanceDto } from '@saas/types';
import { cn } from '@saas/ui';

const CARD_ACCENTS = [
  'border-brand-200 bg-brand-50/90 dark:border-brand-500/20 dark:bg-brand-950/30',
  'border-emerald-200 bg-emerald-50/90 dark:border-emerald-500/20 dark:bg-emerald-950/30',
  'border-violet-200 bg-violet-50/90 dark:border-violet-500/20 dark:bg-violet-950/30',
  'border-amber-200 bg-amber-50/90 dark:border-amber-500/20 dark:bg-amber-950/30',
  'border-sky-200 bg-sky-50/90 dark:border-sky-500/20 dark:bg-sky-950/30',
  'border-rose-200 bg-rose-50/90 dark:border-rose-500/20 dark:bg-rose-950/30',
] as const;

const VALUE_ACCENTS = [
  'text-brand-700 dark:text-brand-300',
  'text-emerald-700 dark:text-emerald-300',
  'text-violet-700 dark:text-violet-300',
  'text-amber-700 dark:text-amber-300',
  'text-sky-700 dark:text-sky-300',
  'text-rose-700 dark:text-rose-300',
] as const;

export function EmployeeLeaveBalanceCards({
  balances,
  isLoading,
}: {
  balances: LeaveBalanceDto[];
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-32 min-w-[200px] shrink-0 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
          />
        ))}
      </div>
    );
  }

  if (balances.length === 0) {
    return (
      <p className="text-sm text-slate-500">No leave balances available.</p>
    );
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600">
      {balances.map((balance, index) => (
        <div
          key={balance.leaveType}
          className={cn(
            'min-w-[200px] shrink-0 rounded-2xl border p-4 shadow-sm',
            CARD_ACCENTS[index % CARD_ACCENTS.length],
          )}
        >
          <p className="truncate text-sm font-medium text-slate-600 dark:text-slate-300">
            {balance.leaveType}
          </p>
          <p
            className={cn(
              'mt-2 text-3xl font-bold tabular-nums tracking-tight',
              VALUE_ACCENTS[index % VALUE_ACCENTS.length],
            )}
          >
            {String(balance.remainingDays).padStart(2, '0')}
          </p>
          <p className="mt-1 text-xs text-slate-500">days remaining</p>
          <p className="mt-2 text-xs text-slate-500">
            {balance.usedDays} used
            {balance.pendingDays > 0 ? ` · ${balance.pendingDays} pending` : ''}
            {' · '}
            {balance.allocatedDays} allocated
          </p>
        </div>
      ))}
    </div>
  );
}
