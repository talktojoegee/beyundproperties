'use client';

import { cn } from '@saas/ui';
import {
  Bot,
  Building2,
  ChevronDown,
  ClipboardList,
  GitBranch,
  KeyRound,
  Lock,
  Search,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  applyLandingAddonPrices,
  filterLandingAddons,
  formatLandingPrice,
  LANDING_ADDON_CATEGORIES,
  LANDING_ADDONS,
  LANDING_FAQ,
  LANDING_TRIAL_DAYS,
  type LandingAddon,
  type LandingAddonCategory,
} from '../../lib/landing-catalog';
import { SiteFrame } from './site-frame';
import { buttonClass } from './ui';

const FEATURES = [
  {
    icon: Building2,
    title: 'Manage your full portfolio',
    body: 'Buildings, units, amenities, and status workflows in one structured property record — residential, commercial, or mixed-use.',
  },
  {
    icon: KeyRound,
    title: 'Tenancy without spreadsheets',
    body: 'Onboard tenants, track leases and renewals, and see occupancy across every unit without chasing files.',
  },
  {
    icon: Wallet,
    title: 'Collect rent with clarity',
    body: 'Invoices, payments, reminders, and outstanding balances stay linked to the right lease, tenant, and property.',
  },
  {
    icon: ClipboardList,
    title: 'Owners, agents, and ops together',
    body: 'Ownership shares, field agents, CRM leads, and day-to-day work share the same people, permissions, and audit trail.',
  },
] as const;

const STEPS = [
  {
    title: 'Create your property workspace',
    body: 'Set up your company, invite managers and agents, and open a workspace ready for your portfolio.',
  },
  {
    title: 'Add buildings, units, and tenants',
    body: 'Capture listings and occupancy, register tenants, and keep leases, ownership, and CRM leads connected.',
  },
  {
    title: 'Collect rent and scale the portfolio',
    body: 'Send invoices, track payments, open the tenant portal, and grow without migrating to another system.',
  },
] as const;

const WORKFLOW = [
  'Lead',
  'Viewing',
  'Lease',
  'Move-in',
  'Collections',
] as const;

const USE_CASES = [
  {
    title: 'Property managers',
    body: 'Run multi-unit buildings with occupancy, leases, maintenance follow-ups, and rent collections in one view.',
  },
  {
    title: 'Estate developers',
    body: 'Track plots, allocations, ownership documents, and sales agents from first inquiry to handover.',
  },
  {
    title: 'Letting and sales agencies',
    body: 'Capture leads in CRM, link them to listings, and move prospects through viewings to signed deals.',
  },
  {
    title: 'Landlords and portfolio owners',
    body: 'See rent performance, vacant units, and renewals across every property without juggling spreadsheets.',
  },
  {
    title: 'Facility and ops teams',
    body: 'Coordinate projects, attendance, and day-to-day site work alongside the same property records.',
  },
  {
    title: 'Finance and admin',
    body: 'Connect invoices, payroll for property staff, and accounting to the leases and units that drive revenue.',
  },
] as const;

export function HomeView({
  currencyCode = 'NGN',
  priceOverrides = [],
}: {
  currencyCode?: string;
  priceOverrides?: Array<{
    slug: string;
    price: number;
    isCore?: boolean;
    name?: string;
  }>;
}) {
  const addons = useMemo(
    () => applyLandingAddonPrices(LANDING_ADDONS, priceOverrides),
    [priceOverrides],
  );

  return (
    <SiteFrame>
      <Hero />
      <Features />
      <How />
      <AddonBoard addons={addons} currencyCode={currencyCode} />
      <Workflow />
      <Solutions />
      <Pricing />
      <PlatformBand />
      <Faq />
      <Close />
    </SiteFrame>
  );
}

function Hero() {
  return (
    <section>
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 md:px-8 md:py-16 lg:grid-cols-2">
        <div className="rise">
          <p className="inline-flex rounded-full bg-orange-soft px-3 py-1 text-xs font-semibold text-orange-deep">
            Property and real estate platform
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.08] text-ink md:text-6xl">
            Run your property business
            <span className="block text-orange">in one place.</span>
          </h1>
          <p className="mt-5 max-w-md text-base text-muted md:text-lg">
            Listings, tenancy, ownership, rent collection, and field agents —
            connected with CRM, finance, and AI so landlords and property
            managers work from one workspace.
          </p>
          <div className="mt-8 flex flex-col gap-2 sm:flex-row">
            <Link href="/register" className={buttonClass()}>
              Start managing properties
            </Link>
            <Link href="/#addons" className={buttonClass('line')}>
              Explore property modules
            </Link>
          </div>
          <p className="mt-4 max-w-md text-sm text-muted">
            Built for estates, agencies, and portfolio managers. Tenants can pay
            and renew in the portal.
          </p>
        </div>
        <div className="relative mx-auto h-80 w-full max-w-xl sm:h-[28rem]">
          <img
            src="/photos/villa-pool.jpg"
            alt="A managed residential property"
            className="h-full w-[84%] rounded-[2rem] object-cover shadow-card"
          />
          <img
            src="/photos/bedroom-white.jpg"
            alt="A unit ready to lease"
            className="absolute right-0 top-4 h-28 w-36 rounded-2xl object-cover shadow-soft ring-4 ring-paper sm:h-36 sm:w-44"
          />
          <img
            src="/photos/living-beige.jpg"
            alt="A living space in the portfolio"
            className="absolute bottom-2 right-2 h-32 w-40 rounded-2xl object-cover shadow-soft ring-4 ring-paper sm:h-40 sm:w-52"
          />
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section
      id="features"
      className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16 md:px-8"
    >
      <h2 className="text-center font-serif text-4xl md:text-5xl">
        Built for how real estate{' '}
        <span className="text-orange">actually runs.</span>
      </h2>
      <p className="mx-auto mt-3 max-w-2xl text-center text-muted">
        One workspace for portfolio, tenancy, collections, and the teams that
        keep properties occupied and paid.
      </p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        {FEATURES.map((feature) => (
          <article
            key={feature.title}
            className="desk-card rounded-[1.75rem] p-6"
          >
            <feature.icon className="size-5 text-orange" aria-hidden />
            <h3 className="mt-4 font-serif text-2xl">{feature.title}</h3>
            <p className="mt-2 text-sm text-muted">{feature.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function How() {
  const [open, setOpen] = useState(0);
  return (
    <section>
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:px-8 lg:grid-cols-2">
        <div>
          <h2 className="font-serif text-4xl md:text-5xl">
            How it <span className="text-orange">works</span>
          </h2>
          <p className="mt-3 max-w-md text-muted">
            Simple to start. Ready for estates, agencies, and multi-site
            managers.
          </p>
          <div className="mt-6 divide-y divide-line">
            {STEPS.map((step, index) => {
              const isOpen = open === index;
              return (
                <button
                  key={step.title}
                  type="button"
                  className="flex w-full items-start gap-4 py-4 text-left"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? -1 : index)}
                >
                  <span
                    className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold',
                      isOpen
                        ? 'bg-orange text-white'
                        : 'border border-line bg-white/70 text-muted',
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{step.title}</span>
                    {isOpen ? (
                      <span className="mt-1 block text-sm text-muted">
                        {step.body}
                      </span>
                    ) : null}
                  </span>
                  <ChevronDown
                    className={cn(
                      'mt-1 size-4 shrink-0 transition',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
        <img
          src="/photos/office.jpg"
          alt="A property operations desk"
          className="h-80 w-full rounded-3xl object-cover shadow-soft md:h-[28rem]"
        />
      </div>
    </section>
  );
}

function AddonBoard({
  addons: catalog,
  currencyCode,
}: {
  addons: LandingAddon[];
  currencyCode: string;
}) {
  const [category, setCategory] = useState<LandingAddonCategory>('property');
  const [query, setQuery] = useState('');
  const addons = useMemo(
    () => filterLandingAddons(catalog, category, query),
    [catalog, category, query],
  );
  const [selectedSlug, setSelectedSlug] = useState(catalog[0]?.slug ?? '');
  const selected =
    addons.find((addon) => addon.slug === selectedSlug) ?? addons[0] ?? null;

  return (
    <section
      id="addons"
      className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16 md:px-8"
    >
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="font-serif text-4xl md:text-5xl">
          Property modules. <span className="text-orange">One platform.</span>
        </h2>
        <p className="mt-3 text-muted">
          Listings, tenancy, ownership, CRM, finance, and AI. Core tools are
          included. Premium modules include a {LANDING_TRIAL_DAYS}-day trial.
        </p>
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative max-w-md flex-1">
          <span className="sr-only">Search modules</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search modules"
            className="h-12 w-full rounded-full border border-white/80 bg-white/80 pr-4 pl-11 shadow-[0_8px_24px_-18px_rgba(90,24,28,0.45)] backdrop-blur"
          />
        </label>
        <p className="text-sm text-muted">
          {addons.length} module{addons.length === 1 ? '' : 's'}
        </p>
      </div>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {LANDING_ADDON_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.id)}
            className={cn(
              'tap h-11 shrink-0 rounded-full px-4 text-sm font-semibold',
              category === item.id
                ? 'bg-orange text-white shadow-[0_10px_24px_-14px_rgba(192,0,0,0.65)]'
                : 'bg-white/75 text-ink',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_22rem]">
        <div className="grid gap-4 sm:grid-cols-2">
          {addons.map((addon) => {
            const Icon = addon.icon;
            const active = selected?.slug === addon.slug;
            return (
              <button
                key={addon.slug}
                type="button"
                onClick={() => setSelectedSlug(addon.slug)}
                className={cn(
                  'desk-card rounded-[1.75rem] p-5 text-left transition duration-200',
                  active
                    ? 'shadow-soft ring-2 ring-orange/25'
                    : 'hover:-translate-y-0.5 hover:shadow-soft',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-2xl bg-orange-soft text-orange">
                    <Icon className="size-5" />
                  </span>
                  {addon.popular ? (
                    <span className="rounded-full bg-gold px-2 py-1 text-[11px] font-semibold text-ink">
                      Popular
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-4 font-serif text-2xl">{addon.name}</h3>
                <p className="mt-1 text-sm text-muted">
                  {addon.shortDescription}
                </p>
                <p className="mt-4 text-sm font-semibold text-orange-deep">
                  {addon.isCore
                    ? 'Included'
                    : formatLandingPrice(addon.priceMonthly, currencyCode)}
                </p>
              </button>
            );
          })}
        </div>
        {selected ? (
          <aside className="desk-brand-panel h-fit rounded-[1.75rem] p-6 text-white">
            <p className="text-xs font-semibold tracking-wide text-gold-light">
              {selected.isCore
                ? 'Included with every workspace'
                : 'Marketplace module'}
            </p>
            <h3 className="mt-2 font-serif text-3xl text-white">
              {selected.name}
            </h3>
            <p className="mt-3 text-sm text-white/80">
              {selected.shortDescription}
            </p>
            <ul className="mt-5 space-y-2 text-sm text-white/90">
              {selected.features.map((feature) => (
                <li key={feature}>• {feature}</li>
              ))}
            </ul>
            <Link
              href="/register"
              className={buttonClass(
                'line',
                'mt-6 border-transparent bg-white text-orange shadow-soft hover:bg-orange-soft hover:text-orange-deep',
              )}
            >
              {selected.isCore || selected.priceMonthly <= 0
                ? 'Start with this module'
                : `Try it for ${LANDING_TRIAL_DAYS} days`}
            </Link>
          </aside>
        ) : (
          <p className="text-muted">No modules match that search.</p>
        )}
      </div>
    </section>
  );
}

function Workflow() {
  return (
    <section className="bg-cream-deep">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:px-8 lg:grid-cols-2">
        <div>
          <h2 className="font-serif text-4xl md:text-5xl">
            From inquiry to occupied unit.
          </h2>
          <p className="mt-3 max-w-md text-muted">
            Listing interest, viewing, lease, move-in, and rent — with an audit
            trail the whole team can follow.
          </p>
          <ol className="mt-6 flex flex-wrap gap-2">
            {WORKFLOW.map((step, index) => (
              <li
                key={step}
                className="rounded-full bg-white/80 px-4 py-2 text-sm font-semibold shadow-[0_8px_20px_-16px_rgba(90,24,28,0.5)]"
              >
                <span className="text-orange">{index + 1}.</span> {step}
              </li>
            ))}
          </ol>
          <ul className="mt-6 space-y-2 text-sm text-ink-soft">
            {[
              'Lead follow-ups in CRM',
              'Lease renewals',
              'Rent reminders and invoices',
              'Ownership allocations',
              'Agent commission tracking',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <GitBranch className="size-4 text-orange" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <img
          src="/photos/glass.jpg"
          alt="A residential building in the portfolio"
          className="h-80 w-full rounded-3xl object-cover"
        />
      </div>
    </section>
  );
}

function Solutions() {
  return (
    <section
      id="solutions"
      className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16 md:px-8"
    >
      <h2 className="text-center font-serif text-4xl md:text-5xl">
        Built for every side of <span className="text-orange">real estate</span>
      </h2>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {USE_CASES.map((item) => (
          <article key={item.title} className="desk-card rounded-[1.75rem] p-6">
            <h3 className="font-serif text-2xl">{item.title}</h3>
            <p className="mt-2 text-sm text-muted">{item.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-24">
      <div className="mx-auto max-w-6xl px-5 py-16 md:px-8">
        <h2 className="font-serif text-4xl md:text-5xl">
          Pay for the modules your{' '}
          <span className="text-orange">portfolio needs.</span>
        </h2>
        <p className="mt-3 max-w-2xl text-muted">
          Core tools are included. Free and premium addons install from the
          marketplace — premium modules include a {LANDING_TRIAL_DAYS}-day
          trial.
        </p>
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <article className="desk-card rounded-[1.75rem] p-6">
            <p className="text-sm font-semibold text-muted">
              Traditional software
            </p>
            <h3 className="mt-2 font-serif text-3xl">
              Pay for the whole bundle
            </h3>
            <p className="mt-3 text-sm text-muted">
              Feature packs you do not use still sit on the invoice.
            </p>
          </article>
          <article className="rounded-[1.75rem] bg-orange-soft p-6 shadow-[0_16px_36px_-24px_rgba(192,0,0,0.35)]">
            <p className="text-sm font-semibold text-orange-deep">
              This platform
            </p>
            <h3 className="mt-2 font-serif text-3xl">Modular by design</h3>
            <ul className="mt-4 space-y-2 text-sm">
              <li>Core: HR and Property Settings included</li>
              <li>Free addons: Estates, AI Assistant, and more</li>
              <li>Premium: Properties, CRM, Payroll, Communications</li>
              <li>
                {LANDING_TRIAL_DAYS}-day trials on paid modules before you
                subscribe
              </li>
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

function PlatformBand() {
  const points = [
    {
      icon: ShieldCheck,
      title: 'Role-based access',
      body: 'Managers, agents, and finance see only what their role allows.',
    },
    {
      icon: Lock,
      title: 'Audit trail',
      body: 'Lease, ownership, and payment changes stay attributable.',
    },
    {
      icon: Bot,
      title: 'AI Assistant',
      body: 'A free addon for workspace questions and portfolio insights.',
    },
  ];
  return (
    <section className="mx-auto grid max-w-6xl gap-5 px-5 py-16 md:grid-cols-3 md:px-8">
      {points.map((point) => (
        <article key={point.title} className="desk-card rounded-[1.75rem] p-6">
          <point.icon className="size-5 text-orange" aria-hidden />
          <h3 className="mt-4 font-serif text-2xl">{point.title}</h3>
          <p className="mt-2 text-sm text-muted">{point.body}</p>
        </article>
      ))}
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="scroll-mt-24">
      <div className="mx-auto max-w-3xl px-5 py-16 md:px-8">
        <h2 className="font-serif text-4xl">
          Questions from <span className="text-orange">the workspace</span>
        </h2>
        <div className="mt-6 divide-y divide-line">
          {LANDING_FAQ.map((item, index) => {
            const isOpen = open === index;
            return (
              <button
                key={item.question}
                type="button"
                className="w-full py-4 text-left"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? -1 : index)}
              >
                <span className="flex items-start gap-3">
                  <span className="mt-1 size-2 shrink-0 rounded-full bg-orange" />
                  <span className="font-medium">{item.question}</span>
                </span>
                {isOpen ? (
                  <span className="mt-2 block pl-5 text-sm text-muted">
                    {item.answer}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Close() {
  return (
    <section className="px-5 py-16 md:px-8">
      <div className="desk-brand-panel mx-auto grid max-w-6xl items-center gap-8 rounded-[2rem] p-6 text-white md:grid-cols-2 md:p-10">
        <div>
          <h2 className="font-serif text-4xl text-white md:text-5xl">
            Ready to run your properties from one workspace?
          </h2>
          <p className="mt-3 max-w-md text-white/80">
            Listings, tenants, rent, and your team — connected so you spend less
            time chasing records and more time filling units.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link
              href="/register"
              className={buttonClass(
                'line',
                'border-transparent bg-white text-orange shadow-soft hover:bg-orange-soft hover:text-orange-deep',
              )}
            >
              Create your property workspace
            </Link>
            <Link
              href="/portal/login"
              className={buttonClass(
                'line',
                'border-white/40 bg-white/10 text-white hover:bg-white/20',
              )}
            >
              Tenant portal
            </Link>
          </div>
        </div>
        <img
          src="/photos/airy.jpg"
          alt="A sunlit apartment ready to let"
          className="h-64 w-full rounded-3xl object-cover md:h-72"
        />
      </div>
    </section>
  );
}
