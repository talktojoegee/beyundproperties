'use client';

import { cn } from '@saas/ui';
import { Building2, KeyRound, Layers } from 'lucide-react';
import Link from 'next/link';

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
} as const;

function StatPill({
  label,
  value,
  icon,
  tone,
  href,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  tone: keyof typeof TONE_STYLES;
  href?: string;
}) {
  const styles = TONE_STYLES[tone];
  const inner = (
    <>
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
      </span>
    </>
  );

  const className = cn(
    'flex shrink-0 items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-3 shadow-sm transition duration-200',
    'dark:border-white/10 dark:bg-slate-900/70',
    href && 'hover:-translate-y-px hover:border-slate-300 hover:shadow-md',
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {inner}
      </Link>
    );
  }

  return <div className={className}>{inner}</div>;
}

export function BuildingPortfolioStrip({
  buildingCount,
  unitCount,
  isLoading,
}: {
  buildingCount: number;
  unitCount: number;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <div className="mb-5 flex gap-3 overflow-hidden pb-1">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-[4.25rem] w-44 shrink-0 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
    );
  }

  const avgUnits =
    buildingCount > 0
      ? (Math.round((unitCount / buildingCount) * 10) / 10).toFixed(1)
      : '—';

  return (
    <div className="mb-5 -mx-1 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
      <div className="flex min-w-max gap-2.5">
        <StatPill
          label="Buildings"
          value={buildingCount}
          icon={<Building2 className="h-4 w-4" />}
          tone="indigo"
        />
        <StatPill
          label="Units"
          value={unitCount}
          icon={<KeyRound className="h-4 w-4" />}
          tone="blue"
          href="/dashboard/properties/units"
        />
        <StatPill
          label="Avg units / building"
          value={avgUnits}
          icon={<Layers className="h-4 w-4" />}
          tone="emerald"
        />
      </div>
    </div>
  );
}
