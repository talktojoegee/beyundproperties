'use client';

import type { PropertyStatusStatDto } from '@saas/types';
import { cn } from '@saas/ui';
import {
  BadgeCheck,
  Building2,
  CircleDashed,
  CircleOff,
  Handshake,
  KeyRound,
  PauseCircle,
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
  violet: {
    icon: 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
    active:
      'border-violet-400/60 bg-violet-50/90 ring-violet-500/25 dark:bg-violet-950/40',
  },
  rose: {
    icon: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
    active:
      'border-rose-400/60 bg-rose-50/90 ring-rose-500/25 dark:bg-rose-950/40',
  },
  brand: {
    icon: 'bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300',
    active:
      'border-brand-400/60 bg-brand-50/90 ring-brand-500/25 dark:bg-brand-950/40',
  },
} as const;

type Tone = keyof typeof TONE_STYLES;

function mapStatusColorToTone(color: string, index: number): Tone {
  const tones: Tone[] = [
    'brand',
    'blue',
    'emerald',
    'amber',
    'violet',
    'rose',
    'indigo',
  ];
  switch (color) {
    case 'green':
      return 'emerald';
    case 'blue':
      return 'blue';
    case 'amber':
      return 'amber';
    case 'violet':
      return 'violet';
    case 'red':
      return 'rose';
    case 'brand':
      return 'brand';
    default:
      return tones[index % tones.length];
  }
}

function statusIcon(slug: string, label: string): ReactNode {
  const key = `${slug} ${label}`.toLowerCase();
  if (key.includes('active') && !key.includes('inactive')) {
    return <BadgeCheck className="h-4 w-4" />;
  }
  if (key.includes('inactive')) {
    return <CircleOff className="h-4 w-4" />;
  }
  if (key.includes('transaction')) {
    return <Handshake className="h-4 w-4" />;
  }
  if (key.includes('sold')) {
    return <BadgeCheck className="h-4 w-4" />;
  }
  if (key.includes('rent')) {
    return <KeyRound className="h-4 w-4" />;
  }
  if (key.includes('archiv') || key.includes('closed')) {
    return <PauseCircle className="h-4 w-4" />;
  }
  return <CircleDashed className="h-4 w-4" />;
}

function StatusChip({
  label,
  value,
  icon,
  tone,
  active,
  onClick,
}: {
  label: string;
  value: number;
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
          {value}
        </span>
      </span>
    </button>
  );
}

export function PropertyStatusStatCards({
  stats,
  isLoading,
  activeStatus,
  onStatusChange,
}: {
  stats?: { total: number; byStatus: PropertyStatusStatDto[] };
  isLoading?: boolean;
  activeStatus: string;
  onStatusChange: (status: string) => void;
}) {
  if (isLoading) {
    return (
      <div className="mb-5 flex gap-3 overflow-hidden pb-1">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-[4.25rem] w-40 shrink-0 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
    );
  }

  const items = stats?.byStatus ?? [];

  return (
    <div className="mb-5 -mx-1 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
      <div className="flex min-w-max gap-2.5">
        <StatusChip
          label="All"
          value={stats?.total ?? 0}
          icon={<Building2 className="h-4 w-4" />}
          tone="indigo"
          active={!activeStatus}
          onClick={() => onStatusChange('')}
        />
        {items.map((item, index) => (
          <StatusChip
            key={item.slug}
            label={item.label}
            value={item.count}
            icon={statusIcon(item.slug, item.label)}
            tone={mapStatusColorToTone(item.color, index)}
            active={activeStatus === item.slug}
            onClick={() =>
              onStatusChange(activeStatus === item.slug ? '' : item.slug)
            }
          />
        ))}
      </div>
    </div>
  );
}
