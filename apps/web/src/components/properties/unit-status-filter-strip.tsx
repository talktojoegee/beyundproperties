'use client';

import { cn } from '@saas/ui';
import {
  CircleDashed,
  Hammer,
  KeyRound,
  LayoutGrid,
  UserRound,
} from 'lucide-react';
import type { ReactNode } from 'react';

const TONE_STYLES = {
  indigo: {
    icon: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
    active:
      'border-indigo-400/60 bg-indigo-50/90 ring-indigo-500/25 dark:bg-indigo-950/40',
  },
  emerald: {
    icon: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    active:
      'border-emerald-400/60 bg-emerald-50/90 ring-emerald-500/25 dark:bg-emerald-950/40',
  },
  blue: {
    icon: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
    active: 'border-sky-400/60 bg-sky-50/90 ring-sky-500/25 dark:bg-sky-950/40',
  },
  amber: {
    icon: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    active:
      'border-amber-400/60 bg-amber-50/90 ring-amber-500/25 dark:bg-amber-950/40',
  },
} as const;

type Tone = keyof typeof TONE_STYLES;

const CHIPS: Array<{
  value: string;
  label: string;
  tone: Tone;
  icon: ReactNode;
}> = [
  {
    value: '',
    label: 'All units',
    tone: 'indigo',
    icon: <LayoutGrid className="h-4 w-4" />,
  },
  {
    value: 'vacant',
    label: 'Vacant',
    tone: 'emerald',
    icon: <KeyRound className="h-4 w-4" />,
  },
  {
    value: 'occupied',
    label: 'Occupied',
    tone: 'blue',
    icon: <UserRound className="h-4 w-4" />,
  },
  {
    value: 'maintenance',
    label: 'Maintenance',
    tone: 'amber',
    icon: <Hammer className="h-4 w-4" />,
  },
];

function FilterChip({
  label,
  value,
  icon,
  tone,
  active,
  onClick,
}: {
  label: string;
  value?: number;
  icon: ReactNode;
  tone: Tone;
  active?: boolean;
  onClick: () => void;
}) {
  const styles = TONE_STYLES[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex shrink-0 items-center gap-3 rounded-2xl border bg-white/90 px-4 py-3 text-left shadow-sm transition duration-200',
        'hover:-translate-y-px hover:shadow-md active:scale-[0.99]',
        'dark:border-white/10 dark:bg-slate-900/70',
        active
          ? cn('ring-2 ring-offset-1 dark:ring-offset-slate-950', styles.active)
          : 'border-slate-200/90',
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
      <span className="min-w-[4.5rem]">
        <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <span className="mt-0.5 block text-xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-50">
          {typeof value === 'number' ? (
            value
          ) : (
            <CircleDashed className="h-5 w-5 text-slate-300" />
          )}
        </span>
      </span>
    </button>
  );
}

export function UnitStatusFilterStrip({
  activeStatus,
  counts,
  isLoading,
  onStatusChange,
}: {
  activeStatus: string;
  counts?: Partial<Record<string, number>> & { all?: number };
  isLoading?: boolean;
  onStatusChange: (status: string) => void;
}) {
  if (isLoading) {
    return (
      <div className="mb-5 flex gap-3 overflow-hidden pb-1">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-[4.25rem] w-40 shrink-0 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="mb-5 -mx-1 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
      <div className="flex min-w-max gap-2.5">
        {CHIPS.map((chip) => {
          const count = chip.value === '' ? counts?.all : counts?.[chip.value];
          return (
            <FilterChip
              key={chip.value || 'all'}
              label={chip.label}
              value={count}
              icon={chip.icon}
              tone={chip.tone}
              active={activeStatus === chip.value}
              onClick={() =>
                onStatusChange(activeStatus === chip.value ? '' : chip.value)
              }
            />
          );
        })}
      </div>
    </div>
  );
}
