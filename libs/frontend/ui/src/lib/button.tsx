'use client';

import { forwardRef } from 'react';
import { cn } from './utils';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/25 hover:shadow-brand-600/40 hover:from-brand-500 hover:to-brand-600',
  secondary:
    'border border-white/50 bg-white/60 text-slate-900 shadow-sm backdrop-blur-sm hover:bg-white/80 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-100 dark:hover:bg-slate-800/80',
  danger:
    'bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-lg shadow-rose-600/25 hover:shadow-rose-600/40',
  ghost:
    'bg-transparent text-slate-700 hover:bg-white/50 dark:text-slate-200 dark:hover:bg-white/5',
  outline:
    'border border-white/60 bg-white/50 text-slate-700 shadow-sm backdrop-blur-sm hover:bg-white/70 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200 dark:hover:bg-slate-900/70',
};

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading,
      children,
      disabled,
      type = 'button',
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'liquid-pill inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';
