'use client';

import { LOGISTICS_SHELL_NAV } from '@saas/constants';
import { cn } from '@saas/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';

function toDashboardHref(href: string): string {
  if (href.startsWith('/dashboard')) return href;
  return `/dashboard${href.startsWith('/') ? href : `/${href}`}`;
}

function isNavActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) {
    return pathname === href;
  }

  // Create shipment is sidebar-only — don't mark Manage Shipments active there.
  if (
    href === '/dashboard/logistics/shipments' &&
    pathname.startsWith('/dashboard/logistics/shipments/new')
  ) {
    return false;
  }

  if (href === '/dashboard/logistics/address-book') {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const moreSpecificSibling = LOGISTICS_SHELL_NAV.some((other) => {
    const otherHref = toDashboardHref(other.href);
    if (otherHref === href) return false;
    if (!otherHref.startsWith(`${href}/`) && otherHref !== href) return false;
    return (
      pathname === otherHref ||
      pathname.startsWith(`${otherHref}/`) ||
      (other.exact && pathname === otherHref)
    );
  });

  if (moreSpecificSibling) {
    return false;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function LogisticsShell({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
        {action}
      </div>

      <nav className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {LOGISTICS_SHELL_NAV.map((item) => {
          const href = toDashboardHref(item.href);
          const active = isNavActive(pathname, href, item.exact);
          return (
            <Link
              key={item.id}
              href={href}
              className={cn(
                'rounded-xl px-3 py-1.5 text-sm font-medium transition',
                active
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              {item.label}
            </Link>
          );
        })}
        <Link
          href="/track"
          target="_blank"
          rel="noreferrer"
          className="ml-auto rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Public tracking
        </Link>
      </nav>

      {children}
    </div>
  );
}
