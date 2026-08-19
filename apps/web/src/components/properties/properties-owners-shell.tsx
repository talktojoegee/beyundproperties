'use client';

import { OWNERS_NAV_TABS } from '@saas/constants';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@saas/ui';
import { PropertiesAddonGate } from './properties-addon-gate';
import { PropertiesCrmAddonGate } from './properties-crm-addon-gate';

const TAB_ACCENTS: Record<string, string> = {
  'owners-directory': 'from-emerald-500/20 to-teal-500/10',
};

export function PropertiesOwnersShell({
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
    <PropertiesAddonGate title={title} description={description} action={action}>
      <PropertiesCrmAddonGate featureLabel="Property Owners">
        <div className="mb-6 overflow-x-auto rounded-2xl border border-emerald-200/60 bg-gradient-to-r from-emerald-50/90 via-white/90 to-teal-50/50 p-1.5 shadow-sm backdrop-blur-md dark:border-emerald-500/20 dark:from-emerald-950/30 dark:via-slate-900/80 dark:to-teal-950/20">
          <div className="flex w-max min-w-full gap-1.5">
            {OWNERS_NAV_TABS.map((item) => {
              const href = `/dashboard${item.href}`;
              const active =
                pathname === href || pathname.startsWith(`${href}/`);

              return (
                <Link
                  key={item.id}
                  href={href}
                  className={cn(
                    'relative overflow-hidden rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-all duration-300',
                    active
                      ? 'bg-white text-emerald-700 shadow-md ring-1 ring-emerald-200/60 dark:bg-slate-900 dark:text-emerald-300 dark:ring-emerald-500/30'
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100',
                  )}
                >
                  {active ? (
                    <span
                      className={cn(
                        'pointer-events-none absolute inset-0 bg-gradient-to-br opacity-70',
                        TAB_ACCENTS[item.id] ?? 'from-emerald-500/10 to-transparent',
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
