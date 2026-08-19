'use client';

import { RECORDS_NAV_TABS } from '@saas/constants';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@saas/ui';
import { PropertiesAddonGate } from './properties-addon-gate';
import { PropertiesCrmAddonGate } from './properties-crm-addon-gate';

const TAB_ACCENTS: Record<string, string> = {
  'records-by-property': 'from-sky-500/20 to-blue-500/10',
  'records-all': 'from-emerald-500/20 to-teal-500/10',
};

function isRecordsNavActive(pathname: string, href: string) {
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

export function PropertiesRecordsShell({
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
      <PropertiesCrmAddonGate featureLabel="Ownership Records">
        <div className="mb-6 overflow-x-auto rounded-2xl border border-sky-200/60 bg-gradient-to-r from-sky-50/90 via-white/90 to-emerald-50/50 p-1.5 shadow-sm backdrop-blur-md dark:border-sky-500/20 dark:from-sky-950/30 dark:via-slate-900/80 dark:to-emerald-950/20">
          <div className="flex w-max min-w-full gap-1.5">
            {RECORDS_NAV_TABS.map((item) => {
              const href = `/dashboard${item.href}`;
              const active = isRecordsNavActive(pathname, item.href);

              return (
                <Link
                  key={item.id}
                  href={href}
                  className={cn(
                    'relative overflow-hidden rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-all duration-300',
                    active
                      ? 'bg-white text-sky-700 shadow-md ring-1 ring-sky-200/60 dark:bg-slate-900 dark:text-sky-300 dark:ring-sky-500/30'
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100',
                  )}
                >
                  {active ? (
                    <span
                      className={cn(
                        'pointer-events-none absolute inset-0 bg-gradient-to-br opacity-70',
                        TAB_ACCENTS[item.id] ?? 'from-sky-500/10 to-transparent',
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
