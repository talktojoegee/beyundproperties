'use client';

import {
  ALLOCATION_NAV_TABS,
  OWNERSHIP_NAV_OPERATIONS,
  RECORDS_NAV_TABS,
  type PropertySectionNavItem,
} from '@saas/constants';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@saas/ui';
import { PropertiesCrmAddonGate } from './properties-crm-addon-gate';
import { OwnershipAddonGate } from './ownership-addon-gate';

function isOwnershipNavActive(
  pathname: string,
  item: { id: string; href: string },
) {
  const href = `/dashboard${item.href}`;

  if (item.id === 'ownership-overview') {
    return pathname === href;
  }
  if (item.id === 'ownership-owners') {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  if (item.id === 'ownership-records') {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  if (item.id === 'ownership-allocation') {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  if (item.href.startsWith('/properties/ownership/')) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isRecordsNavActive(pathname: string, href: string) {
  const fullHref = `/dashboard${href}`;
  if (href === '/properties/ownership-records') {
    return (
      pathname === fullHref ||
      (pathname.startsWith(`${fullHref}/`) &&
        !pathname.startsWith(`${fullHref}/all`))
    );
  }
  return pathname === fullHref || pathname.startsWith(`${fullHref}/`);
}

export function isAllocationNavActive(pathname: string, href: string) {
  const fullHref = `/dashboard${href}`;
  if (href === '/properties/allocation') {
    return pathname === fullHref;
  }
  if (href === '/properties/allocation/requests') {
    return pathname === fullHref || pathname.startsWith(`${fullHref}/`);
  }
  return pathname === fullHref || pathname.startsWith(`${fullHref}/`);
}

function SectionNav({
  tabs,
  isActive,
  className,
}: {
  tabs: PropertySectionNavItem[];
  isActive: (pathname: string, href: string) => boolean;
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <div
      className={cn(
        'overflow-x-auto rounded-xl border border-slate-200/80 bg-white p-1 dark:border-slate-700 dark:bg-slate-900',
        className,
      )}
    >
      <div className="flex w-max min-w-full gap-1">
        {tabs.map((item) => {
          const href = `/dashboard${item.href}`;
          const active = isActive(pathname, item.href);

          return (
            <Link
              key={item.id}
              href={href}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                active
                  ? 'bg-brand-600 text-white dark:bg-brand-600 dark:text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100',
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function OwnershipSubNav({
  variant,
}: {
  variant: 'records' | 'allocation';
}) {
  const tabs = variant === 'records' ? RECORDS_NAV_TABS : ALLOCATION_NAV_TABS;
  const isActive =
    variant === 'records' ? isRecordsNavActive : isAllocationNavActive;

  return (
    <SectionNav
      tabs={tabs}
      isActive={isActive}
      className="mb-4 border-brand-200/60 bg-brand-50/30 dark:border-brand-500/20 dark:bg-brand-950/20"
    />
  );
}

export function PropertiesOwnershipShell({
  title,
  description,
  children,
  action,
  subNav,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  subNav?: 'records' | 'allocation';
}) {
  return (
    <OwnershipAddonGate title={title} description={description} action={action}>
      <PropertiesCrmAddonGate featureLabel="Ownership & Allocation">
        <div className="mb-6">
          <SectionNav
            tabs={OWNERSHIP_NAV_OPERATIONS}
            isActive={(currentPathname, href) => {
              const item = OWNERSHIP_NAV_OPERATIONS.find(
                (entry) => entry.href === href,
              );
              return item
                ? isOwnershipNavActive(currentPathname, item)
                : currentPathname === `/dashboard${href}`;
            }}
          />
        </div>
        {subNav ? <OwnershipSubNav variant={subNav} /> : null}
        {children}
      </PropertiesCrmAddonGate>
    </OwnershipAddonGate>
  );
}
