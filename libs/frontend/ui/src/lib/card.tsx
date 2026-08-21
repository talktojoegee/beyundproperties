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
    bg: 'from-brand-700 to-brand-500',
    ring: 'ring-brand-200',
    icon: 'bg-white/20 text-white',
  },
  violet: {
    bg: 'from-brand-800 to-brand-600',
    ring: 'ring-brand-200',
    icon: 'bg-white/20 text-white',
  },
  blue: {
    bg: 'from-brand-700 to-flame-orange',
    ring: 'ring-orange-200',
    icon: 'bg-white/20 text-white',
  },
  emerald: {
    bg: 'from-emerald-500 to-teal-600',
    ring: 'ring-emerald-200',
    icon: 'bg-white/20 text-white',
  },
  amber: {
    bg: 'from-amber-500 to-orange-500',
    ring: 'ring-amber-200',
    icon: 'bg-white/20 text-white',
  },
  rose: {
    bg: 'from-rose-500 to-pink-600',
    ring: 'ring-rose-200',
    icon: 'bg-white/20 text-white',
  },
  indigo: {
    bg: 'from-brand-900 to-brand-700',
    ring: 'ring-brand-200',
    icon: 'bg-white/20 text-white',
  },
  gray: {
    bg: 'from-slate-500 to-slate-600',
    ring: 'ring-slate-200',
    icon: 'bg-white/20 text-white',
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
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  color?: keyof typeof COLOR_SCHEMES;
  active?: boolean;
  onClick?: () => void;
  dense?: boolean;
}) {
  const scheme = COLOR_SCHEMES[color] ?? COLOR_SCHEMES.violet;
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'relative h-full overflow-hidden rounded-2xl bg-gradient-to-br text-left text-white shadow-xl transition-all duration-500 ease-out',
        dense ? 'p-3' : 'p-4 sm:p-5',
        scheme.bg,
        onClick &&
          'cursor-pointer hover:-translate-y-0.5 hover:shadow-2xl active:scale-[0.98]',
        active && `ring-4 ${scheme.ring}`,
      )}
    >
      <div className="relative z-10 flex h-full items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <p
            className={cn(
              'min-h-[2.5rem] line-clamp-2 font-medium text-white/80',
              dense ? 'text-xs' : 'text-sm',
            )}
          >
            {label}
          </p>
          <p
            className={cn(
              'flex min-h-[2.5rem] items-center font-bold tabular-nums leading-none tracking-tight',
              dense
                ? responsiveFigureClass(value, 'donut')
                : responsiveFigureClass(value, 'colorStat'),
            )}
          >
            {value}
          </p>
          <p
            className={cn(
              'mt-1 min-h-[1rem] truncate text-xs text-white/70',
              !hint && 'invisible',
            )}
          >
            {hint || '\u00a0'}
          </p>
        </div>
        {icon && (
          <div
            className={cn(
              'flex shrink-0 items-center justify-center rounded-xl backdrop-blur-sm',
              dense ? 'h-9 w-9' : 'h-11 w-11',
              scheme.icon,
            )}
          >
            {icon}
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-6 -left-6 h-28 w-28 rounded-full bg-white/5" />
    </Tag>
  );
}
