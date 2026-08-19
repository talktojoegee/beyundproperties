'use client';

import { cn } from '@saas/ui';
import type { ReactNode } from 'react';

export type WorkflowTimelineTone =
  | 'completed'
  | 'active'
  | 'pending'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger';

const toneStyles: Record<
  WorkflowTimelineTone,
  { node: string; ring: string; line: string }
> = {
  completed: {
    node: 'border-emerald-500 bg-emerald-500 text-white shadow-emerald-500/20',
    ring: 'ring-emerald-100 dark:ring-emerald-900/40',
    line: 'bg-emerald-200 dark:bg-emerald-900/50',
  },
  active: {
    node: 'border-amber-500 bg-amber-500 text-white shadow-amber-500/25',
    ring: 'ring-4 ring-amber-100 dark:ring-amber-900/40',
    line: 'bg-amber-200 dark:bg-amber-900/40',
  },
  pending: {
    node: 'border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900',
    ring: '',
    line: 'bg-slate-200 dark:bg-slate-700',
  },
  neutral: {
    node: 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
    ring: '',
    line: 'bg-slate-200 dark:bg-slate-700',
  },
  success: {
    node: 'border-emerald-500 bg-emerald-500 text-white shadow-emerald-500/20',
    ring: '',
    line: 'bg-emerald-200 dark:bg-emerald-900/50',
  },
  warning: {
    node: 'border-amber-500 bg-amber-500 text-white shadow-amber-500/20',
    ring: '',
    line: 'bg-amber-200 dark:bg-amber-900/40',
  },
  danger: {
    node: 'border-red-500 bg-red-500 text-white shadow-red-500/20',
    ring: '',
    line: 'bg-red-200 dark:bg-red-900/40',
  },
};

export function WorkflowTimeline({ children }: { children: ReactNode }) {
  return <ol className="relative space-y-0">{children}</ol>;
}

export function WorkflowTimelineItem({
  icon,
  tone = 'neutral',
  isLast = false,
  children,
}: {
  icon: ReactNode;
  tone?: WorkflowTimelineTone;
  isLast?: boolean;
  children: ReactNode;
}) {
  const styles = toneStyles[tone];

  return (
    <li className="relative flex gap-4 pb-8 last:pb-0">
      <div className="relative flex flex-col items-center">
        <div
          className={cn(
            'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 shadow-sm',
            styles.node,
            styles.ring,
            tone === 'active' && 'animate-pulse',
          )}
        >
          {icon}
        </div>
        {!isLast ? (
          <span
            aria-hidden
            className={cn(
              'absolute top-9 bottom-0 left-1/2 w-0.5 -translate-x-1/2',
              styles.line,
            )}
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </li>
  );
}
