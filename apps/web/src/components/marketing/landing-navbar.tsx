'use client';

import { cn, ThemeToggle } from '@saas/ui';
import { Building2, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  fetchPlatformPublicSettings,
  type PlatformPublicSettings,
} from '../../lib/platform-public-settings';
import { MarketingCtaLink } from './marketing-cta-link';

const NAV_LINKS = [
  { href: '/#features', label: 'Features' },
  { href: '/#addons', label: 'Modules' },
  { href: '/#solutions', label: 'Solutions' },
  { href: '/#pricing', label: 'Pricing' },
  { href: '/#faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
] as const;

export function LandingNavbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [settings, setSettings] = useState<PlatformPublicSettings | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    void fetchPlatformPublicSettings().then(setSettings);
  }, []);

  const brandName = settings?.name || 'Workspace Engine';
  const logoUrl = settings?.logoUrl;

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-all duration-300',
        scrolled
          ? 'border-b border-slate-200 bg-white/95 shadow-sm dark:border-slate-800 dark:bg-slate-950/95'
          : 'border-b border-transparent bg-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5"
          onClick={() => setOpen(false)}
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={`${brandName} logo`}
              className="h-9 w-auto max-w-[140px] shrink-0 object-contain object-left"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
          )}
          <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
            {brandName}
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          <MarketingCtaLink href="/login" variant="ghost">
            Log in
          </MarketingCtaLink>
          <MarketingCtaLink href="/register">Get Started</MarketingCtaLink>
        </div>

        <button
          type="button"
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-xl px-3 py-3 text-sm font-medium text-slate-700 dark:text-slate-200"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Theme
              </span>
              <ThemeToggle />
            </div>
            <div className="mt-3 grid gap-2">
              <MarketingCtaLink
                href="/login"
                variant="outline"
                className="w-full justify-center"
              >
                Log in
              </MarketingCtaLink>
              <MarketingCtaLink
                href="/register"
                className="w-full justify-center"
              >
                Get Started
              </MarketingCtaLink>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
