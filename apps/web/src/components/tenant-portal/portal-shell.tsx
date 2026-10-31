'use client';

import { useResidentPortalStore } from '@saas/stores';
import {
  logoutResidentPortal,
  useResidentPortalSession,
  useTenantPortalHome,
} from '../../lib/tenant-portal';
import { Button, cn } from '@saas/ui';
import {
  Building2,
  CreditCard,
  Home,
  KeyRound,
  LogOut,
  RefreshCw,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';

const NAV = [
  { href: '/portal', label: 'Home', icon: Home, exact: true },
  { href: '/portal/lease', label: 'Lease', icon: KeyRound },
  { href: '/portal/payments', label: 'Payments', icon: CreditCard },
  { href: '/portal/renew', label: 'Renew', icon: RefreshCw },
  { href: '/portal/profile', label: 'Profile', icon: User },
] as const;

export function TenantPortalShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { hydrated, isAuthenticated, workspace, resident } =
    useResidentPortalSession();
  const { data: home } = useTenantPortalHome();

  useEffect(() => {
    if (useResidentPortalStore.persist.hasHydrated()) {
      useResidentPortalStore.getState().setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace('/portal/login');
    }
  }, [hydrated, isAuthenticated, router]);

  const brand = home?.workspace ?? workspace;
  const person = home?.resident ?? resident;

  if (!hydrated || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {brand?.logoUrl ? (
              <img
                src={brand.logoUrl}
                alt={brand.name}
                className="h-9 w-auto max-w-[140px] object-contain object-left"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
                <Building2 className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {brand?.name ?? 'Tenant portal'}
              </p>
              <p className="text-xs text-slate-500">Tenant portal</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                {person?.firstName} {person?.lastName}
              </p>
              <p className="text-xs text-slate-500">{person?.email}</p>
            </div>
            <Button variant="outline" size="sm" onClick={logoutResidentPortal}>
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium',
                  active
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
      {(brand?.supportEmail || brand?.supportPhone) && (
        <footer className="border-t border-slate-200/80 py-6 text-center text-sm text-slate-500 dark:border-slate-800">
          Need help? Contact your property manager
          {brand.supportEmail ? ` at ${brand.supportEmail}` : ''}
          {brand.supportPhone ? ` · ${brand.supportPhone}` : ''}
        </footer>
      )}
    </div>
  );
}
