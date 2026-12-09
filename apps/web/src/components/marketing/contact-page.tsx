'use client';

import {
  fetchPlatformPublicSettings,
  socialHref,
  type PlatformPublicSettings,
} from '../../lib/platform-public-settings';
import { publicApiRequest } from '../../lib/public-api';
import { ApiError } from '@saas/api-client';
import {
  Building2,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react';
import { LandingFooter } from './landing-footer';
import { LandingNavbar } from './landing-navbar';
import { MarketingCtaLink } from './marketing-cta-link';
import { ScrollToTop } from './scroll-to-top';
import { SectionHeading } from './section-heading';
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  TwitterIcon,
  YouTubeIcon,
} from './social-icons';
import { TurnstileWidget } from './turnstile-widget';

type ContactConfig = {
  turnstileSiteKey: string | null;
  captchaRequired: boolean;
};

function SocialIconButton({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-brand-300 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-brand-500 dark:hover:text-brand-300"
    >
      {children}
    </a>
  );
}

export function ContactPage() {
  const [settings, setSettings] = useState<PlatformPublicSettings | null>(null);
  const [contactConfig, setContactConfig] = useState<ContactConfig | null>(
    null,
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [status, setStatus] = useState<
    'idle' | 'submitting' | 'success' | 'error'
  >('idle');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    void fetchPlatformPublicSettings().then(setSettings);
    void publicApiRequest<ContactConfig>('/platform/contact/config')
      .then(setContactConfig)
      .catch(() =>
        setContactConfig({ turnstileSiteKey: null, captchaRequired: false }),
      );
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage('');

    if (!settings?.contactEmail) {
      setStatus('error');
      setStatusMessage(
        'A support email has not been configured yet. Please use the phone number or social channels.',
      );
      return;
    }

    if (!turnstileToken) {
      setStatus('error');
      setStatusMessage('Please complete the security check before sending.');
      return;
    }

    setStatus('submitting');
    try {
      const result = await publicApiRequest<{ message: string }>(
        '/platform/contact',
        {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            company: company.trim() || undefined,
            message: message.trim(),
            turnstileToken,
          }),
        },
      );
      setStatus('success');
      setStatusMessage(result.message);
      setName('');
      setEmail('');
      setCompany('');
      setMessage('');
      setTurnstileToken(null);
      setTurnstileResetKey((value) => value + 1);
    } catch (error) {
      setStatus('error');
      setStatusMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to send your message. Please try again.',
      );
      setTurnstileToken(null);
      setTurnstileResetKey((value) => value + 1);
    }
  }

  const inputClassName =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-brand-500/30 placeholder:text-slate-400 focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500';

  return (
    <div className="landing-page min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <LandingNavbar />
      <main>
        <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(192,0,0,0.08),_transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(192,0,0,0.16),_transparent_55%)]" />
          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeading
              eyebrow="Contact"
              title="Let’s talk about your property workspace"
              description="Reach our team for portfolio onboarding, partnership enquiries, or product questions. We typically respond within one business day."
            />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          {!settings ? (
            <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading contact details…
            </div>
          ) : (
            <div className="grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
              <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {settings.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        Platform support &amp; sales
                      </p>
                    </div>
                  </div>

                  <ul className="mt-6 space-y-4">
                    {settings.contactPhone ? (
                      <li className="flex gap-3">
                        <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Phone
                          </p>
                          <a
                            href={`tel:${settings.contactPhone.replace(/\s+/g, '')}`}
                            className="text-sm font-medium text-slate-900 hover:text-brand-700 dark:text-white"
                          >
                            {settings.contactPhone}
                          </a>
                        </div>
                      </li>
                    ) : null}
                    {settings.contactEmail ? (
                      <li className="flex gap-3">
                        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Email
                          </p>
                          <a
                            href={`mailto:${settings.contactEmail}`}
                            className="text-sm font-medium text-slate-900 hover:text-brand-700 dark:text-white"
                          >
                            {settings.contactEmail}
                          </a>
                        </div>
                      </li>
                    ) : null}
                    {settings.contactAddress ? (
                      <li className="flex gap-3">
                        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Address
                          </p>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">
                            {settings.contactAddress}
                          </p>
                        </div>
                      </li>
                    ) : null}
                    {!settings.contactPhone &&
                    !settings.contactEmail &&
                    !settings.contactAddress ? (
                      <li className="text-sm text-slate-500">
                        Contact details will appear here once configured in the
                        admin console.
                      </li>
                    ) : null}
                  </ul>

                  {socials.length > 0 ? (
                    <div className="mt-8 border-t border-slate-100 pt-6 dark:border-slate-800">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Social
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {socials.map((item) => (
                          <SocialIconButton
                            key={item.key}
                            href={item.href}
                            label={item.label}
                          >
                            {item.icon}
                          </SocialIconButton>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-6 dark:border-slate-700 dark:bg-slate-900/40">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Prefer a guided demo?
                  </p>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    Create a property workspace and explore listings, tenancy,
                    and rent tools at your own pace — or message us for a demo.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <MarketingCtaLink href="/register">
                      Get started
                    </MarketingCtaLink>
                    <MarketingCtaLink href="/#addons" variant="outline">
                      Browse modules
                    </MarketingCtaLink>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900/60">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Send a message
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  Tell us a little about your team. We’ll follow up from the
                  support inbox configured for this platform.
                </p>
                <form
                  className="mt-6 space-y-4"
                  onSubmit={(event) => void handleSubmit(event)}
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-1.5 text-sm">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        Full name
                      </span>
                      <input
                        required
                        value={name}
                        placeholder="e.g. Ada Okonkwo"
                        autoComplete="name"
                        onChange={(event) => setName(event.target.value)}
                        className={inputClassName}
                      />
                    </label>
                    <label className="block space-y-1.5 text-sm">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        Work email
                      </span>
                      <input
                        required
                        type="email"
                        value={email}
                        placeholder="you@company.com"
                        autoComplete="email"
                        onChange={(event) => setEmail(event.target.value)}
                        className={inputClassName}
                      />
                    </label>
                  </div>
                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      Company
                    </span>
                    <input
                      value={company}
                      placeholder="Optional — your organisation"
                      autoComplete="organization"
                      onChange={(event) => setCompany(event.target.value)}
                      className={inputClassName}
                    />
                  </label>
                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      How can we help?
                    </span>
                    <textarea
                      required
                      rows={5}
                      value={message}
                      placeholder="Tell us about your team, timeline, or the modules you want to use…"
                      onChange={(event) => setMessage(event.target.value)}
                      className={inputClassName}
                    />
                  </label>

                  {contactConfig?.turnstileSiteKey ? (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-slate-500">
                        Security check
                      </p>
                      <TurnstileWidget
                        siteKey={contactConfig.turnstileSiteKey}
                        theme="auto"
                        resetKey={turnstileResetKey}
                        onToken={setTurnstileToken}
                      />
                    </div>
                  ) : (
                    <p className="text-sm text-amber-700 dark:text-amber-300">
                      Security check is loading or unavailable. Refresh if this
                      persists.
                    </p>
                  )}

                  {statusMessage ? (
                    <p
                      className={`text-sm ${
                        status === 'success'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : status === 'error'
                            ? 'text-rose-600 dark:text-rose-300'
                            : 'text-slate-500'
                      }`}
                    >
                      {statusMessage}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={status === 'submitting' || !turnstileToken}
                    className="inline-flex items-center justify-center rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {status === 'submitting' ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending…
                      </>
                    ) : (
                      'Send message'
                    )}
                  </button>
                </form>
                <p className="mt-4 text-xs text-slate-500">
                  Or email us directly at{' '}
                  {settings.contactEmail ? (
                    <a
                      className="font-medium text-brand-700 dark:text-brand-300"
                      href={`mailto:${settings.contactEmail}`}
                    >
                      {settings.contactEmail}
                    </a>
                  ) : (
                    <span>the address configured in Settings</span>
                  )}
                  . Looking for product docs?{' '}
                  <Link
                    href="/#faq"
                    className="font-medium text-brand-700 dark:text-brand-300"
                  >
                    Visit the FAQ
                  </Link>
                  .
                </p>
              </div>
            </div>
          )}
        </section>
      </main>
      <LandingFooter />
      <ScrollToTop />
    </div>
  );
}
