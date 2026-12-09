'use client';

import { cn } from '@saas/ui';
import { Fraunces, Outfit } from 'next/font/google';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Heart, Menu, X } from 'lucide-react';
import { DeskThemeToggle } from './desk-theme-toggle';
import { deskThemeClass, useDeskTheme } from './desk-theme';
import { useSavedHomes } from './saved-homes';
import { buttonClass } from './ui';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-desk-sans',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-desk-serif',
});

const links = [
  { href: '/#features', label: 'Features' },
  { href: '/#addons', label: 'Modules' },
  { href: '/listings', label: 'Property Listing' },
  { href: '/#solutions', label: 'Solutions' },
  { href: '/#pricing', label: 'Pricing' },
  { href: '/#faq', label: 'FAQ' },
] as const;

function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8', className)} aria-hidden>
      <path
        className="fill-orange"
        d="M16 3.2 29.2 15.2V28.6H2.8V15.2L16 3.2z"
      />
      <rect className="fill-cream" x="13" y="17.2" width="6" height="11.4" />
    </svg>
  );
}

function Logo({ tone = 'ink' }: { tone?: 'ink' | 'paper' }) {
  return (
    <Link href="/" className="flex items-center gap-2">
      <Mark />
      <span
        className={cn(
          'text-lg font-semibold tracking-tight',
          tone === 'paper' ? 'text-paper' : 'text-ink',
        )}
      >
        Beyund
      </span>
    </Link>
  );
}

function isActive(pathname: string, href: string) {
  if (href.startsWith('/#')) {
    return pathname === '/';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const saved = useSavedHomes((state) => state.saved);
  const hydrated = useSavedHomes((state) => state.hydrated);
  const hydrate = useSavedHomes((state) => state.hydrate);
  const themeMode = useDeskTheme((state) => state.mode);
  const hydrateTheme = useDeskTheme((state) => state.hydrate);

  useEffect(() => {
    hydrate();
    hydrateTheme();
  }, [hydrate, hydrateTheme]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div
      className={cn(
        'desk-site',
        deskThemeClass(themeMode),
        outfit.variable,
        fraunces.variable,
      )}
    >
      <a
        href="#main"
        className="sr-only absolute left-4 top-3 z-50 rounded-full bg-ink px-4 py-2 text-paper focus:not-sr-only"
      >
        Skip to content
      </a>
      <header className="desk-bar sticky top-0 z-40">
        <div className="mx-auto grid h-16 max-w-6xl grid-cols-[auto_1fr_auto] items-center gap-3 px-5 md:h-20 md:gap-4 md:px-8">
          <Logo />
          <nav className="hidden items-center justify-center gap-5 lg:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'text-sm font-medium text-ink-soft hover:text-ink',
                  isActive(pathname, link.href) && 'font-semibold text-ink',
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center justify-end gap-1 sm:gap-2">
            <DeskThemeToggle className="hidden sm:grid" />
            <Link
              href="/saved"
              className="tap relative grid size-11 place-items-center rounded-full text-ink"
              aria-label="Saved homes"
            >
              <Heart className="size-5" />
              {hydrated && saved.length > 0 ? (
                <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-orange text-[10px] font-semibold text-white">
                  {saved.length}
                </span>
              ) : null}
            </Link>
            <Link
              href="/portal/login"
              className="hidden h-11 items-center rounded-full px-3 text-sm font-medium text-ink-soft hover:text-ink md:inline-flex"
            >
              Resident desk
            </Link>
            <Link
              href="/login"
              className="hidden h-11 items-center rounded-full px-3 text-sm font-medium text-ink-soft hover:text-ink md:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className={cn(buttonClass('primary'), 'hidden sm:inline-flex')}
            >
              Get started
            </Link>
            <button
              type="button"
              className="tap grid size-11 place-items-center rounded-full lg:hidden"
              aria-label="Menu"
              onClick={() => setOpen(true)}
            >
              <Menu className="size-5" />
            </button>
          </div>
        </div>
        {open ? (
          <div
            className="fixed inset-0 z-50 bg-night/40 lg:hidden"
            onClick={() => setOpen(false)}
          >
            <div
              className="ml-auto flex h-full w-[min(100%,20rem)] flex-col bg-paper p-5"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <Logo />
                <div className="flex items-center gap-1">
                  <DeskThemeToggle />
                  <button
                    type="button"
                    className="grid size-11 place-items-center"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                  >
                    <X className="size-5" />
                  </button>
                </div>
              </div>
              <nav className="mt-8 flex flex-col gap-1">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="rounded-2xl px-3 py-3 text-lg"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/portal/login"
                  className="rounded-2xl px-3 py-3 text-lg"
                >
                  Resident desk
                </Link>
                <Link href="/login" className="rounded-2xl px-3 py-3 text-lg">
                  Sign in
                </Link>
                <Link href="/agents" className="rounded-2xl px-3 py-3 text-lg">
                  People
                </Link>
              </nav>
              <Link
                href="/register"
                className={cn(buttonClass('primary'), 'mt-auto')}
              >
                Get started
              </Link>
            </div>
          </div>
        ) : null}
      </header>
      <div id="main">{children}</div>
      <footer className="bg-night text-paper">
        <div className="grid gap-10 px-5 py-12 md:grid-cols-5 md:px-8">
          <div>
            <p className="text-xs font-semibold tracking-wide text-night-muted">
              ABOUT
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/about"
                  className="text-night-muted hover:text-paper"
                >
                  The house
                </Link>
              </li>
              <li>
                <Link
                  href="/agents"
                  className="text-night-muted hover:text-paper"
                >
                  People
                </Link>
              </li>
              <li>
                <Link
                  href="/careers"
                  className="text-night-muted hover:text-paper"
                >
                  Careers
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-night-muted">
              RESIDENTS
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/portal/login"
                  className="text-night-muted hover:text-paper"
                >
                  Resident desk
                </Link>
              </li>
              <li>
                <Link
                  href="/portal/login"
                  className="text-night-muted hover:text-paper"
                >
                  Renew a lease
                </Link>
              </li>
              <li>
                <Link
                  href="/portal/login"
                  className="text-night-muted hover:text-paper"
                >
                  Request a repair
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-night-muted">
              OWNERS
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/login"
                  className="text-night-muted hover:text-paper"
                >
                  Owner desk
                </Link>
              </li>
              <li>
                <Link
                  href="/services"
                  className="text-night-muted hover:text-paper"
                >
                  Management
                </Link>
              </li>
              <li>
                <Link
                  href="/insights"
                  className="text-night-muted hover:text-paper"
                >
                  Notes
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-night-muted">
              MODULES
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/listings"
                  className="text-night-muted hover:text-paper"
                >
                  Property listing
                </Link>
              </li>
              <li>
                <Link
                  href="/#addons"
                  className="text-night-muted hover:text-paper"
                >
                  Properties
                </Link>
              </li>
              <li>
                <Link
                  href="/#addons"
                  className="text-night-muted hover:text-paper"
                >
                  Tenancy
                </Link>
              </li>
              <li>
                <Link
                  href="/#addons"
                  className="text-night-muted hover:text-paper"
                >
                  CRM &amp; finance
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-night-muted">
              VISIT
            </p>
            <p className="mt-3 text-sm text-night-muted">
              Level 12, 90 Collins Street
              <br />
              Melbourne VIC 3000
            </p>
            <p className="mt-2 text-sm text-night-muted">+61 3 9000 2100</p>
          </div>
        </div>
        <div className="grid gap-6 border-t border-night-soft px-5 py-8 md:grid-cols-[1fr_1.1fr] md:px-8">
          <div>
            <Logo tone="paper" />
            <p className="mt-4 text-sm text-night-muted">
              © {new Date().getFullYear()} Beyund. Property, tenancy, and
              portfolio operations in one workspace.
            </p>
            <p className="mt-2 text-sm">
              <Link href="/legal" className="text-night-muted hover:text-paper">
                Privacy and terms
              </Link>
            </p>
          </div>
          <form
            className="md:justify-self-end"
            onSubmit={(event) => {
              event.preventDefault();
              if (!email.includes('@')) return;
              setDone(true);
            }}
          >
            <p className="font-medium">Sign up to the note</p>
            <p className="mt-1 text-sm text-night-muted">
              A short letter when the book changes. No weekly noise.
            </p>
            {done ? (
              <p className="mt-4 text-sm text-orange-soft">
                You&apos;re on the list. We&apos;ll write when it matters.
              </p>
            ) : (
              <div className="mt-4 flex max-w-md flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Email address"
                  className="h-12 flex-1 rounded-full border border-white/15 bg-white/10 px-4 text-white placeholder:text-white/60"
                />
                <button className={buttonClass('primary')} type="submit">
                  Get started
                </button>
              </div>
            )}
          </form>
        </div>
      </footer>
    </div>
  );
}
