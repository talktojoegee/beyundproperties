'use client';

import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { cn } from '@saas/ui';

export function AppLogo({
  href = '/dashboard',
  name,
  logoUrl,
  variant = 'sidebar',
  showName = true,
  className,
  onNavigate,
}: {
  href?: string;
  name?: string;
  logoUrl?: string | null;
  variant?: 'sidebar' | 'login' | 'preview';
  showName?: boolean;
  className?: string;
  onNavigate?: () => void;
}) {
  const displayName = name ?? 'Workspace Engine';
  const usesDefaultLogo = !logoUrl;

  const logoDims =
    variant === 'login'
      ? 'h-16 max-w-[240px]'
      : variant === 'preview'
        ? 'h-10 max-w-[160px]'
        : 'h-9 max-w-[140px]';

  const image = usesDefaultLogo ? (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm',
        variant === 'login' ? 'h-16 w-16' : 'h-9 w-9',
      )}
    >
      <Building2 className={variant === 'login' ? 'h-8 w-8' : 'h-5 w-5'} />
    </div>
  ) : (
    <img
      src={logoUrl}
      alt={`${displayName} logo`}
      className={cn(logoDims, 'w-auto shrink-0 object-contain object-left')}
    />
  );

  const content = (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
      {variant === 'login' && usesDefaultLogo ? (
        <div className="rounded-xl bg-brand-900 px-4 py-3">
          <Building2 className="h-10 w-10 text-white" />
        </div>
      ) : (
        image
      )}
      {showName && usesDefaultLogo && variant === 'login' && (
        <span className="auth-brand-name truncate text-xl font-semibold text-brand-900">
          {displayName}
        </span>
      )}
      {showName && !usesDefaultLogo && variant !== 'sidebar' && (
        <span
          className={cn(
            'truncate font-semibold',
            variant === 'login'
              ? 'text-xl text-brand-900 dark:text-brand-100'
              : 'text-white',
          )}
        >
          {displayName}
        </span>
      )}
      {showName && usesDefaultLogo && variant === 'sidebar' && (
        <span className="truncate text-sm font-semibold text-white">
          {displayName}
        </span>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        onClick={onNavigate}
        className={cn(
          'min-w-0 cursor-pointer',
          showName ? 'flex-1' : 'shrink-0',
        )}
        title={displayName}
      >
        {content}
      </Link>
    );
  }

  return content;
}
