import { cn } from '@saas/ui';
import Link from 'next/link';
import { ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'inverse';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/25 hover:shadow-brand-600/40',
  secondary:
    'border border-white/50 bg-white/60 text-slate-900 shadow-sm backdrop-blur-sm hover:bg-white/80 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-100',
  outline:
    'border border-slate-300/80 bg-white/50 text-slate-700 shadow-sm hover:bg-white/80 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200',
  ghost:
    'bg-transparent text-slate-700 hover:bg-white/50 dark:text-slate-200 dark:hover:bg-white/5',
  inverse: 'bg-white text-slate-900 hover:bg-slate-100',
};

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base h-12',
};

export function MarketingCtaLink({
  href,
  children,
  variant = 'primary',
  size = 'md',
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </Link>
  );
}
