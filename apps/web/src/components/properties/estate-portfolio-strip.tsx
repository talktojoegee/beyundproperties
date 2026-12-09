'use client';

import type { PropertyEstatePortfolioOverviewDto } from '@saas/types';
import { cn } from '@saas/ui';
import { Building2, CircleDollarSign, Home, TrendingUp } from 'lucide-react';

const TONE_STYLES = {
  indigo: {
    icon: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
  },
  blue: {
    icon: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  },
  emerald: {
    icon: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
  amber: {
    icon: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
} as const;

function formatMoney(amount: string | number) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function StatPill({
  label,
  value,
  hint,
  icon,
  tone,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: React.ReactNode;
  tone: keyof typeof TONE_STYLES;
}) {
  const styles = TONE_STYLES[tone];

  return (
    <div
      className={cn(
        'flex shrink-0 items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-3 shadow-sm transition duration-200',
        'dark:border-white/10 dark:bg-slate-900/70',
      )}
    >
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
          styles.icon,
        )}
      >
        {icon}
      </span>
      <span>
        <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <span className="mt-0.5 block text-xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-50">
          {value}
        </span>
        {hint ? (
          <span className="mt-0.5 block text-[11px] text-slate-400">
            {hint}
          </span>
        ) : null}
      </span>
    </div>
  );
}

export function EstatePortfolioStrip({
  portfolio,
  isLoading,
}: {
  portfolio?: PropertyEstatePortfolioOverviewDto;
  isLoading?: boolean;
}) {
  if (isLoading || !portfolio) {
    return (
      <div className="flex gap-3 overflow-hidden pb-1">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-[4.25rem] w-44 shrink-0 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
      <div className="flex min-w-max gap-2.5">
        <StatPill
          label="Properties"
          value={portfolio.propertyCount}
          hint={`${portfolio.activePropertyCount} active`}
          icon={<Building2 className="h-4 w-4" />}
          tone="indigo"
        />
        <StatPill
          label="Units"
          value={portfolio.unitCount}
          hint={`${portfolio.occupancyRate}% occupied`}
          icon={<Home className="h-4 w-4" />}
          tone="blue"
        />
        <StatPill
          label="Monthly leases"
          value={formatMoney(portfolio.monthlyLeaseRevenue)}
          hint={`${portfolio.activeLeases} active`}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="emerald"
        />
        <StatPill
          label="Portfolio value"
          value={formatMoney(portfolio.totalRentalValue)}
          hint={`Listings ${formatMoney(portfolio.totalListingValue)}`}
          icon={<CircleDollarSign className="h-4 w-4" />}
          tone="amber"
        />
      </div>
    </div>
  );
}
