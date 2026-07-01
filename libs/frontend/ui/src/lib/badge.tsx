import { ReactNode } from 'react';
import { cn } from './utils';

type Tone = 'gray' | 'green' | 'red' | 'amber' | 'blue' | 'brand' | 'violet';

const tones: Record<Tone, string> = {
  gray: 'border border-slate-200/60 bg-slate-100/80 text-slate-700 backdrop-blur-sm dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-300',
  green:
    'border border-emerald-200/60 bg-emerald-100/80 text-emerald-700 backdrop-blur-sm dark:border-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-300',
  red: 'border border-rose-200/60 bg-rose-100/80 text-rose-700 backdrop-blur-sm dark:border-rose-500/20 dark:bg-rose-950/40 dark:text-rose-300',
  amber:
    'border border-amber-200/60 bg-amber-100/80 text-amber-700 backdrop-blur-sm dark:border-amber-500/20 dark:bg-amber-950/40 dark:text-amber-300',
  blue: 'border border-sky-200/60 bg-sky-100/80 text-sky-700 backdrop-blur-sm dark:border-sky-500/20 dark:bg-sky-950/40 dark:text-sky-300',
  brand:
    'border border-brand-200/60 bg-brand-100/80 text-brand-700 backdrop-blur-sm dark:border-brand-500/20 dark:bg-brand-950/40 dark:text-brand-300',
  violet:
    'border border-violet-200/60 bg-violet-100/80 text-violet-700 backdrop-blur-sm dark:border-violet-500/20 dark:bg-violet-950/40 dark:text-violet-300',
};

export function Badge({
  children,
  tone = 'gray',
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
