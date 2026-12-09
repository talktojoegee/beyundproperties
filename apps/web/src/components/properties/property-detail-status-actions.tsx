'use client';

import type { PropertyStatusOptionDto } from '@saas/types';
import { Badge, cn } from '@saas/ui';
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  Home,
  Lock,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { getStatusBadgeTone } from '../../lib/property-utils';

type TransitionStyle = {
  icon: LucideIcon;
  iconWrap: string;
  button: string;
};

const TRANSITION_STYLES: Record<string, TransitionStyle> = {
  sold: {
    icon: CircleDollarSign,
    iconWrap:
      'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
    button:
      'border-violet-200/70 hover:border-violet-300/90 hover:bg-violet-50/60 dark:border-violet-800/40 dark:hover:bg-violet-950/25',
  },
  rented: {
    icon: Home,
    iconWrap:
      'bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-200',
    button:
      'border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-700/50 dark:hover:bg-slate-800/40',
  },
  closed: {
    icon: Lock,
    iconWrap:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/45 dark:text-amber-200',
    button:
      'border-amber-200/70 hover:border-amber-300/90 hover:bg-amber-50/50 dark:border-amber-900/40 dark:hover:bg-amber-950/20',
  },
  archived: {
    icon: Archive,
    iconWrap:
      'bg-rose-100 text-rose-700 dark:bg-rose-950/45 dark:text-rose-300',
    button:
      'border-rose-200/70 hover:border-rose-300/90 hover:bg-rose-50/50 dark:border-rose-900/40 dark:hover:bg-rose-950/20',
  },
  published: {
    icon: Sparkles,
    iconWrap:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/45 dark:text-emerald-300',
    button:
      'border-emerald-200/70 hover:border-emerald-300/90 hover:bg-emerald-50/50 dark:border-emerald-900/40 dark:hover:bg-emerald-950/20',
  },
  active: {
    icon: CheckCircle2,
    iconWrap:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/45 dark:text-emerald-300',
    button:
      'border-emerald-200/70 hover:border-emerald-300/90 hover:bg-emerald-50/50 dark:border-emerald-900/40 dark:hover:bg-emerald-950/20',
  },
  under_transaction: {
    icon: ArrowRight,
    iconWrap:
      'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/45 dark:text-cyan-200',
    button:
      'border-cyan-200/70 hover:border-cyan-300/90 hover:bg-cyan-50/50 dark:border-cyan-900/40 dark:hover:bg-cyan-950/20',
  },
};

const DEFAULT_TRANSITION: TransitionStyle = {
  icon: ArrowRight,
  iconWrap:
    'bg-brand-100 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300',
  button:
    'border-brand-200/60 hover:border-brand-300/80 hover:bg-brand-50/40 dark:border-brand-900/30 dark:hover:bg-brand-950/20',
};

function transitionStyle(slug: string): TransitionStyle {
  return TRANSITION_STYLES[slug] ?? DEFAULT_TRANSITION;
}

export function PropertyDetailStatusActions({
  currentLabel,
  statusMeta,
  transitions,
  disabled,
  onSelect,
}: {
  currentLabel: string;
  statusMeta?: PropertyStatusOptionDto;
  transitions: PropertyStatusOptionDto[];
  disabled?: boolean;
  onSelect: (slug: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-white/70 bg-gradient-to-br from-white/90 via-cream/40 to-orange-soft/30 p-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:from-slate-900/80 dark:via-slate-900/60 dark:to-slate-800/40">
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Current
        </h4>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge
            tone={getStatusBadgeTone(statusMeta?.color)}
            className="px-3 py-1 text-sm shadow-sm"
          >
            {currentLabel}
          </Badge>
        </div>
        <div
          className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br from-orange/10 to-transparent blur-2xl"
          aria-hidden
        />
      </div>

      {transitions.length > 0 ? (
        <div className="space-y-2">
          <p className="px-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Move to
          </p>
          <ul className="space-y-2">
            {transitions.map((status) => {
              const style = transitionStyle(status.slug);
              const Icon = style.icon;
              return (
                <li key={status.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelect(status.slug)}
                    className={cn(
                      'liquid-pill group flex w-full cursor-pointer items-center gap-3 rounded-2xl border bg-white/55 px-3 py-2.5 text-left shadow-sm backdrop-blur-md transition-all duration-300 ease-out',
                      'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500/40',
                      'disabled:cursor-not-allowed disabled:opacity-55',
                      style.button,
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105',
                        style.iconWrap,
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink group-hover:text-ink">
                        {status.label}
                      </span>
                      <span className="block text-xs text-muted">
                        Mark property as {status.label.toLowerCase()}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition duration-300 group-hover:translate-x-0.5 group-hover:text-slate-500" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="rounded-xl bg-white/40 px-3 py-2 text-xs text-muted backdrop-blur-sm dark:bg-white/5">
          You&apos;re on the latest stage for this property — no other moves
          right now.
        </p>
      )}
    </div>
  );
}
