import { ReactNode } from 'react';
import { cn, responsiveFigureClass } from './utils';

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'liquid-surface rounded-2xl transition-all duration-300 ease-out hover:shadow-[0_16px_48px_-12px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_16px_48px_-12px_rgba(0,0,0,0.5)]',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-white/40 px-5 py-4 dark:border-white/5">
      <div>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        {description && (
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function CardBody({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn('p-5', className)}>{children}</div>;
}

/** @deprecated Use CardHeader */
export const CardSectionHeader = CardHeader;

/** @deprecated Use CardBody */
export const CardSectionBody = CardBody;

export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p
            className={cn(
              'mt-2 font-bold tabular-nums leading-tight tracking-tight text-slate-900 dark:text-slate-100',
              responsiveFigureClass(value, 'compact'),
            )}
          >
            {value}
          </p>
          {hint && (
            <p className="mt-1 truncate text-xs text-slate-400">{hint}</p>
          )}
        </div>
        {icon && (
          <div className="shrink-0 rounded-xl bg-brand-500/10 p-2.5 text-brand-600 backdrop-blur-sm">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}

const COLOR_SCHEMES = {
  brand: {
    ring: 'ring-brand-500/30',
    icon: 'bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300',
  },
  violet: {
    ring: 'ring-slate-400/40',
    icon: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
  },
  blue: {
    ring: 'ring-slate-400/40',
    icon: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
  },
  emerald: {
    ring: 'ring-emerald-500/30',
    icon: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
  amber: {
    ring: 'ring-amber-500/30',
    icon: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  },
  rose: {
    ring: 'ring-rose-500/30',
    icon: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
  },
  indigo: {
    ring: 'ring-slate-400/40',
    icon: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
  },
  gray: {
    ring: 'ring-slate-400/40',
    icon: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
  },
} as const;

export function ColorStatCard({
  label,
  value,
  hint,
  icon,
  color = 'violet',
  active,
  onClick,
  dense = false,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  color?: keyof typeof COLOR_SCHEMES;
  active?: boolean;
  onClick?: () => void;
  dense?: boolean;
}) {
  const scheme = COLOR_SCHEMES[color] ?? COLOR_SCHEMES.violet;
  const Tag = onClick ? 'button' : 'div';
  const figureValue =
    typeof value === 'string' || typeof value === 'number' ? value : 0;

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'relative h-full min-w-0 w-full rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition dark:border-white/10 dark:bg-slate-900/60',
        dense ? 'p-3' : 'p-4 sm:p-5',
        onClick &&
          'cursor-pointer hover:border-slate-300 hover:shadow-md active:scale-[0.99] dark:hover:border-white/20',
        active &&
          `ring-2 ring-offset-1 dark:ring-offset-slate-950 ${scheme.ring}`,
      )}
    >
      <div className="flex h-full items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <p
            className={cn(
              'line-clamp-2 font-medium text-slate-500 dark:text-slate-400',
              dense ? 'text-xs' : 'text-sm',
            )}
          >
            {label}
          </p>
          <p
            className={cn(
              'mt-2 flex items-center font-semibold leading-none text-slate-900 dark:text-slate-100',
              typeof value === 'string' || typeof value === 'number'
                ? 'tabular-nums tracking-tight'
                : 'tracking-normal',
              dense
                ? responsiveFigureClass(figureValue, 'donut')
                : responsiveFigureClass(figureValue, 'colorStat'),
            )}
          >
            {value}
          </p>
          <p
            className={cn(
              'mt-1 min-h-[1rem] truncate text-xs text-slate-400',
              !hint && 'invisible',
            )}
          >
            {hint || '\u00a0'}
          </p>
        </div>
        {icon && (
          <div
            className={cn(
              'flex shrink-0 items-center justify-center rounded-xl',
              dense ? 'h-9 w-9' : 'h-11 w-11',
              scheme.icon,
            )}
          >
            {icon}
          </div>
        )}
      </div>
    </Tag>
  );
}
