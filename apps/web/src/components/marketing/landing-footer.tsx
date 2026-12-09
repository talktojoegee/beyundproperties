'use client';

import {
  fetchPlatformPublicSettings,
  socialHref,
  type PlatformPublicSettings,
} from '../../lib/platform-public-settings';
import { MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  TwitterIcon,
  YouTubeIcon,
} from './social-icons';

const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '/#features', label: 'Features' },
      { href: '/#addons', label: 'Modules' },
      { href: '/#pricing', label: 'Pricing' },
      { href: '/#faq', label: 'FAQ' },
    ],
  },
  {
    title: 'Solutions',
    links: [
      { href: '/#solutions', label: 'Use cases' },
      { href: '/#addons', label: 'Portfolio & listings' },
      { href: '/#addons', label: 'Tenancy & rent' },
      { href: '/#addons', label: 'CRM & agents' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/contact', label: 'Contact us' },
      { href: '/register', label: 'Get started' },
      { href: '/login', label: 'Log in' },
      { href: '/portal/login', label: 'Tenant portal' },
      { href: '/forgot-password', label: 'Forgot password' },
    ],
  },
] as const;

export function LandingFooter() {
  const [settings, setSettings] = useState<PlatformPublicSettings | null>(null);

  useEffect(() => {
    void fetchPlatformPublicSettings().then(setSettings);
  }, []);

  const socials = useMemo(() => {
    if (!settings) return [];
    const items: Array<{
      key: string;
      label: string;
      href: string;
      icon: ReactNode;
    }> = [];
    if (settings.socialTwitter) {
      items.push({
        key: 'twitter',
        label: 'X / Twitter',
        href: socialHref('twitter', settings.socialTwitter),
        icon: <TwitterIcon className="h-4 w-4" />,
      });
    }
    if (settings.socialFacebook) {
      items.push({
        key: 'facebook',
        label: 'Facebook',
        href: socialHref('facebook', settings.socialFacebook),
        icon: <FacebookIcon className="h-4 w-4" />,
      });
    }
    if (settings.socialInstagram) {
      items.push({
        key: 'instagram',
        label: 'Instagram',
        href: socialHref('instagram', settings.socialInstagram),
        icon: <InstagramIcon className="h-4 w-4" />,
      });
    }
    if (settings.socialLinkedIn) {
      items.push({
        key: 'linkedin',
        label: 'LinkedIn',
        href: socialHref('linkedin', settings.socialLinkedIn),
        icon: <LinkedInIcon className="h-4 w-4" />,
      });
    }
    if (settings.socialYoutube) {
      items.push({
        key: 'youtube',
        label: 'YouTube',
        href: socialHref('youtube', settings.socialYoutube),
        icon: <YouTubeIcon className="h-4 w-4" />,
      });
    }
    if (settings.socialWhatsapp) {
      items.push({
        key: 'whatsapp',
        label: 'WhatsApp',
        href: socialHref('whatsapp', settings.socialWhatsapp),
        icon: <MessageCircle className="h-4 w-4" />,
      });
    }
    return items;
  }, [settings]);

  return (
    <footer className="border-t border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              {settings?.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={`${settings.name} logo`}
                  className="h-8 w-auto max-w-[120px] object-contain object-left"
                />
              ) : null}
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {settings?.name || 'Workspace Engine'}
              </p>
            </div>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              One modular platform for business operations. Pay for what you
              use. Grow without switching systems.
            </p>
            {settings?.contactPhone || settings?.contactEmail ? (
              <div className="mt-4 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                {settings.contactPhone ? (
                  <p>
                    <a
                      href={`tel:${settings.contactPhone.replace(/\s+/g, '')}`}
                      className="hover:text-brand-600"
                    >
                      {settings.contactPhone}
                    </a>
                  </p>
                ) : null}
                {settings.contactEmail ? (
                  <p>
                    <a
                      href={`mailto:${settings.contactEmail}`}
                      className="hover:text-brand-600"
                    >
                      {settings.contactEmail}
                    </a>
                  </p>
                ) : null}
              </div>
            ) : null}
            {socials.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {socials.map((item) => (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={item.label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-brand-300 hover:text-brand-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    {item.icon}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {column.title}
              </p>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="text-sm text-slate-600 transition hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-slate-200/80 pt-6 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          © {new Date().getFullYear()} {settings?.name || 'Workspace Engine'}.
          All rights reserved.
        </div>
      </div>
    </footer>
  );
}
