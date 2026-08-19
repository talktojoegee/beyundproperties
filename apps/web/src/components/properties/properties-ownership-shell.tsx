'use client';

import { OWNERSHIP_NAV_OPERATIONS } from '@saas/constants';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@saas/ui';
import { PropertiesAddonGate } from './properties-addon-gate';
import { PropertiesCrmAddonGate } from './properties-crm-addon-gate';

const TAB_ACCENTS: Record<string, string> = {
  'ownership-overview': 'from-brand-500/20 to-violet-500/10',
  'ownership-owners': 'from-emerald-500/20 to-teal-500/10',
  'ownership-records': 'from-sky-500/20 to-blue-500/10',
  'ownership-allocation': 'from-brand-500/20 to-brand-600/10',
  'ownership-transfer': 'from-amber-500/20 to-orange-500/10',
  'ownership-co-ownership': 'from-rose-500/20 to-pink-500/10',
};

function isOwnershipNavActive(pathname: string, item: { id: string; href: string }) {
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

export function PropertiesOwnershipShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <PropertiesAddonGate title={title} description={description}>
      <PropertiesCrmAddonGate featureLabel="Ownership & Allocation">
        <div className="mb-6 overflow-x-auto rounded-2xl border border-slate-200/70 bg-gradient-to-r from-white/90 via-slate-50/90 to-brand-50/40 p-1.5 shadow-sm backdrop-blur-md dark:border-slate-700/70 dark:from-slate-900/90 dark:via-slate-900/80 dark:to-brand-950/20">
          <div className="flex w-max min-w-full gap-1.5">
            {OWNERSHIP_NAV_OPERATIONS.map((item) => {
              const href = `/dashboard${item.href}`;
              const active = isOwnershipNavActive(pathname, item);

              return (
                <Link
                  key={item.id}
                  href={href}
                  className={cn(
                    'relative overflow-hidden rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-all duration-300',
                    active
                      ? 'bg-white text-brand-700 shadow-md ring-1 ring-brand-200/60 dark:bg-slate-900 dark:text-brand-300 dark:ring-brand-500/30'
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100',
                  )}
                >
                  {active ? (
                    <span
                      className={cn(
                        'pointer-events-none absolute inset-0 bg-gradient-to-br opacity-70',
                        TAB_ACCENTS[item.id] ?? 'from-brand-500/10 to-transparent',
                      )}
                    />
                  ) : null}
                  <span className="relative">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
        {children}
      </PropertiesCrmAddonGate>
    </PropertiesAddonGate>
  );
}
