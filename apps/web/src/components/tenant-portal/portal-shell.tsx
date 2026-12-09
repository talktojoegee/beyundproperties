'use client';

import { useResidentPortalStore } from '@saas/stores';
import {
  logoutResidentPortal,
  useResidentPortalSession,
  useTenantPortalHome,
  useTenantPortalInvoicePage,
} from '../../lib/tenant-portal';
import { markInvoicesSeen, useSeenInvoiceIds } from './invoice-badge';
import { cn } from '@saas/ui';
import { Fraunces, Outfit } from 'next/font/google';
import {
  CreditCard,
  FileText,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  ScrollText,
  User,
  Wrench,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { DeskThemeToggle } from '../desk/desk-theme-toggle';
import { deskThemeClass, useDeskTheme } from '../desk/desk-theme';
import { ReactNode, useEffect, useState } from 'react';

const NAV = [
  { href: '/portal', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/portal/lease', label: 'Lease', icon: KeyRound },
  { href: '/portal/payments', label: 'Payments', icon: CreditCard },
  { href: '/portal/receipts', label: 'Receipt', icon: Receipt },
  { href: '/portal/invoices', label: 'Invoice', icon: ScrollText },
  { href: '/portal/maintenance', label: 'Maintenance', icon: Wrench },
  { href: '/portal/documents', label: 'Documents', icon: FileText },
  { href: '/portal/profile', label: 'Profile', icon: User },
] as const;

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-desk-sans',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-desk-serif',
});

function titleFor(pathname: string) {
  return (
    NAV.find((item) =>
      item.exact ? pathname === item.href : pathname.startsWith(item.href),
    )?.label ?? 'Overview'
  );
}

export function TenantPortalShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { hydrated, isAuthenticated, workspace, resident } =
    useResidentPortalSession();
  const { data: home } = useTenantPortalHome();
  const invoices = useTenantPortalInvoicePage({
    page: 1,
    pageSize: 50,
    debouncedQuery: '',
    from: '',
    to: '',
    status: '',
  });
  const [open, setOpen] = useState(false);
  const themeMode = useDeskTheme((state) => state.mode);
  const hydrateTheme = useDeskTheme((state) => state.hydrate);

  useEffect(() => {
    hydrateTheme();
  }, [hydrateTheme]);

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

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const brand = home?.workspace ?? workspace;
  const person = home?.resident ?? resident;
  const lease = home?.lease;
  const seenInvoices = useSeenInvoiceIds(person?.id);
  const newInvoiceCount = (invoices.data?.items ?? []).filter(
    (invoice) => !seenInvoices.has(invoice.id),
  ).length;

  useEffect(() => {
    if (!person?.id || !pathname.startsWith('/portal/invoices')) return;
    markInvoicesSeen(
      person.id,
      (invoices.data?.items ?? []).map((invoice) => invoice.id),
    );
  }, [pathname, person?.id, invoices.data]);
  const name = [person?.firstName, person?.middleName, person?.lastName]
    .filter(Boolean)
    .join(' ');
  const initials =
    `${person?.firstName?.[0] ?? ''}${person?.lastName?.[0] ?? ''}`.toUpperCase();

  if (!hydrated || !isAuthenticated) {
    return (
      <div className="tenant-desk desk-site flex min-h-screen items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-[#c00000] border-t-transparent" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'tenant-desk desk-site min-h-screen',
        deskThemeClass(themeMode),
        outfit.variable,
        fraunces.variable,
      )}
    >
      {open ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-ink/30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <aside
        className={cn(
          'desk-card fixed top-3 bottom-3 left-3 z-40 flex w-[min(248px,calc(100vw-1.5rem))] flex-col rounded-[28px] p-4 sm:top-4 sm:bottom-4 sm:left-4',
          open ? 'flex' : 'hidden lg:flex',
        )}
      >
        <div className="flex items-center justify-between px-2">
          <Link href="/portal" className="flex min-w-0 items-center gap-2">
            <span className="grid size-9 place-items-center rounded-2xl bg-orange-soft text-orange">
              <Home className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-semibold tracking-tight text-ink">
                Beyund
              </span>
              <span className="block truncate text-[11px] text-muted">
                {brand?.name ?? 'Tenant desk'}
              </span>
            </span>
          </Link>
          <button
            type="button"
            className="grid size-8 place-items-center rounded-full text-muted lg:hidden"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          >
            <X className="size-4" />
          </button>
        </div>

        <nav className="mt-6 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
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
                  'flex h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium transition',
                  active
                    ? 'bg-orange text-white shadow-[0_10px_20px_-12px_rgba(192,0,0,0.8)]'
                    : 'text-ink-soft hover:bg-cream',
                )}
              >
                <Icon className="size-[18px] shrink-0" />
                <span className="flex min-w-0 items-center gap-2">
                  {item.label}
                  {item.href === '/portal/invoices' && newInvoiceCount > 0 ? (
                    <span
                      className={cn(
                        'grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] leading-5 font-semibold',
                        active
                          ? 'bg-white text-orange'
                          : 'bg-orange text-white',
                      )}
                      aria-label={`${newInvoiceCount} new invoice${newInvoiceCount === 1 ? '' : 's'}`}
                    >
                      {newInvoiceCount}
                    </span>
                  ) : null}
                </span>
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={logoutResidentPortal}
          className="mt-2 flex h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium text-ink-soft hover:bg-cream"
        >
          <LogOut className="size-[18px]" />
          Sign out
        </button>

        <div className="desk-brand-panel mt-auto rounded-[24px] p-4 text-white">
          <p className="text-sm font-semibold">
            {lease ? `Unit ${lease.unitNumber}` : 'Your tenancy'}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-white/80">
            {lease
              ? `${lease.propertyName}. Rent and receipts live in this desk.`
              : 'Your property manager will attach a lease to this account.'}
          </p>
          <Link
            href="/portal/lease"
            className="mt-4 flex h-10 items-center justify-center rounded-full bg-white text-sm font-semibold text-orange"
          >
            View lease
          </Link>
        </div>
      </aside>

      <div className="min-w-0 px-3 py-4 sm:px-4 lg:pr-6 lg:pl-[280px]">
        <header className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            className="desk-card grid size-11 place-items-center rounded-2xl text-ink lg:hidden"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <Menu className="size-5" />
          </button>
          <h1 className="min-w-0 truncate font-serif text-2xl tracking-tight text-ink sm:text-3xl">
            {titleFor(pathname)}
          </h1>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <DeskThemeToggle />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-ink">{name}</p>
              <p className="text-xs text-muted">
                {person?.portalCode ?? person?.email}
              </p>
            </div>
            <span className="grid size-11 place-items-center rounded-full bg-orange text-sm font-semibold text-white">
              {initials || 'T'}
            </span>
          </div>
        </header>
        <main className="mt-5 min-w-0">{children}</main>
      </div>
    </div>
  );
}
