'use client';

import { Badge, cn } from '@saas/ui';
import { getAddonMarketing } from '@saas/constants';
import { ArrowRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  filterLandingAddons,
  formatLandingPrice,
  LANDING_ADDON_CATEGORIES,
  LANDING_ADDONS,
  type LandingAddon,
  type LandingAddonCategory,
} from '../../lib/landing-catalog';
import { MarketingCtaLink } from './marketing-cta-link';
import { SectionHeading } from './section-heading';

function AddonCard({
  addon,
  selected,
  onSelect,
  currencyCode,
}: {
  addon: LandingAddon;
  selected: boolean;
  onSelect: () => void;
  currencyCode: string;
}) {
  const Icon = addon.icon;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex h-full w-full flex-col rounded-2xl border p-5 text-left transition',
        selected
          ? 'border-brand-400 bg-brand-50/80 shadow-md ring-1 ring-brand-300/50 dark:border-brand-500/50 dark:bg-brand-950 dark:ring-brand-500/30 dark:shadow-none'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700',
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-2.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex flex-wrap justify-end gap-1">
          {addon.popular ? <Badge tone="amber">Popular</Badge> : null}
          {addon.isCore ? <Badge tone="green">Included</Badge> : null}
        </div>
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
        {addon.name}
      </h3>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        {addon.shortDescription}
      </p>
      <p className="mt-4 text-sm font-semibold text-brand-700 dark:text-brand-300">
        {formatLandingPrice(addon.priceMonthly, currencyCode)}
      </p>
    </button>
  );
}

export function AddonExplorer({
  currencyCode = 'NGN',
  addons: addonsProp,
}: {
  currencyCode?: string;
  addons?: LandingAddon[];
}) {
  const catalog = addonsProp?.length ? addonsProp : LANDING_ADDONS;
  const [category, setCategory] = useState<LandingAddonCategory>('all');
  const [query, setQuery] = useState('');
  const addons = useMemo(
    () => filterLandingAddons(catalog, category, query),
    [catalog, category, query],
  );
  const [selectedSlug, setSelectedSlug] = useState<string>(
    addons[0]?.slug ?? '',
  );

  const selected =
    addons.find((addon) => addon.slug === selectedSlug) ?? addons[0] ?? null;

  return (
    <section id="addons" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Build your stack"
          title="Powerful Addons. One Platform."
          description="Don't pay for an oversized software package. Choose the capabilities your business needs and build your own business platform."
        />

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search addons..."
              aria-label="Search addons"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-10 text-sm outline-none ring-brand-500/30 focus:ring-2 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {addons.length} addon{addons.length === 1 ? '' : 's'} available
          </p>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
          {LANDING_ADDON_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              className={cn(
                'shrink-0 rounded-full px-4 py-2 text-sm font-medium transition',
                category === item.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="grid gap-4 sm:grid-cols-2">
            {addons.map((addon) => (
              <AddonCard
                key={addon.slug}
                addon={addon}
                selected={selected?.slug === addon.slug}
                onSelect={() => setSelectedSlug(addon.slug)}
                currencyCode={currencyCode}
              />
            ))}
            {addons.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                No addons match your search. Try another category or keyword.
              </div>
            ) : null}
          </div>

          <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {selected ? (
              <>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                  Feature spotlight
                </p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {selected.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {getAddonMarketing(selected.slug).longDescription}
                </p>
                <ul className="mt-5 space-y-2">
                  {selected.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600 dark:bg-brand-400" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                  <MarketingCtaLink href="/register">
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </MarketingCtaLink>
                  <MarketingCtaLink href="/register" variant="outline">
                    Explore addon
                  </MarketingCtaLink>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Select an addon to see what it can do for your business.
              </p>
            )}
          </aside>
        </div>

        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Build Your Own Business Stack
          </p>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Instead of buying CRM + HR + Accounting + Logistics + Workflow + AI
            as separate products, connect the addons you need around one
            platform.
          </p>
        </div>
      </div>
    </section>
  );
}
