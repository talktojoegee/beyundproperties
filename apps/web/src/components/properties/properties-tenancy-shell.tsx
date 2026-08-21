'use client';

import { TENANCY_NAV_OPERATIONS } from '@saas/constants';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@saas/ui';
import { PropertiesCrmAddonGate } from './properties-crm-addon-gate';
import { TenancyAddonGate } from './tenancy-addon-gate';

function isTenancyNavActive(
  pathname: string,
  item: { id: string; href: string },
) {
  const href = `/dashboard${item.href}`;

  if (item.id === 'tenancy-overview') {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PropertiesTenancyShell({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <TenancyAddonGate title={title} description={description} action={action}>
      <PropertiesCrmAddonGate featureLabel="Tenancy & Occupancy">
        <div className="mb-6 overflow-x-auto rounded-xl border border-slate-200/80 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex w-max min-w-full gap-1">
            {TENANCY_NAV_OPERATIONS.map((item) => {
              const href = `/dashboard${item.href}`;
              const active = isTenancyNavActive(pathname, item);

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
        {children}
      </PropertiesCrmAddonGate>
    </TenancyAddonGate>
  );
}
