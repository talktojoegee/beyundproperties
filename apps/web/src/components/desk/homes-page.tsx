'use client';

import { cn } from '@saas/ui';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import {
  filterListings,
  homeTypes,
  intentLabel,
  parsePropertySearch,
  suburbs,
  type Intent,
  type PropertySearch,
} from './catalog';
import { ListingCard } from './listing-card';
import { SiteFrame } from './site-frame';
import { PageIntro, controlClass } from './ui';

function HomesBook() {
  const router = useRouter();
  const params = useSearchParams();
  const search = parsePropertySearch(
    Object.fromEntries(params.entries()) as Record<string, unknown>,
  );
  const [q, setQ] = useState(search.q);
  const groups = filterListings(search);

  const set = (partial: Partial<PropertySearch>) => {
    const next = { ...search, ...partial };
    const query = new URLSearchParams();
    if (next.intent !== 'all') query.set('intent', next.intent);
    if (next.q) query.set('q', next.q);
    if (next.beds) query.set('beds', String(next.beds));
    if (next.type !== 'all') query.set('type', next.type);
    if (next.sort !== 'featured') query.set('sort', next.sort);
    if (next.suburb !== 'all') query.set('suburb', next.suburb);
    const suffix = query.toString();
    router.replace(suffix ? `/homes?${suffix}` : '/homes');
  };

  return (
    <SiteFrame>
      <PageIntro
        kicker="The book"
        title="Homes for rent, lease, and sale."
        lede="Weekly rents, longer leases, and private sales. Filter the lane first — prices are not comparable across them."
      />
      <div className="mx-auto max-w-6xl px-5 pb-16 md:px-8">
        <form
          className="grid gap-3 rounded-3xl bg-paper p-4 ring-1 ring-line md:grid-cols-6"
          onSubmit={(event) => {
            event.preventDefault();
            set({ q });
          }}
        >
          <label className="md:col-span-2">
            <span className="sr-only">Search</span>
            <input
              className={controlClass}
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Suburb, street, or home"
            />
          </label>
          <select
            className={controlClass}
            value={search.suburb}
            onChange={(event) => set({ suburb: event.target.value })}
            aria-label="Suburb"
          >
            <option value="all">All suburbs</option>
            {suburbs.map((suburb) => (
              <option key={suburb.slug} value={suburb.slug}>
                {suburb.name}
              </option>
            ))}
          </select>
          <select
            className={controlClass}
            value={search.type}
            onChange={(event) => set({ type: event.target.value })}
            aria-label="Type"
          >
            <option value="all">All types</option>
            {homeTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
          <select
            className={controlClass}
            value={String(search.beds)}
            onChange={(event) => set({ beds: Number(event.target.value) })}
            aria-label="Bedrooms"
          >
            <option value="0">Any beds</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
          </select>
          <select
            className={controlClass}
            value={search.sort}
            onChange={(event) =>
              set({ sort: event.target.value as PropertySearch['sort'] })
            }
            aria-label="Sort"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price, low</option>
            <option value="price-desc">Price, high</option>
          </select>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {(['all', 'rent', 'lease', 'sale'] as const).map((intent) => (
            <button
              key={intent}
              type="button"
              onClick={() => set({ intent })}
              className={cn(
                'tap h-11 rounded-full px-4 text-sm font-semibold',
                search.intent === intent
                  ? 'bg-night text-paper'
                  : 'bg-paper ring-1 ring-line',
              )}
            >
              {intent === 'all' ? 'All' : intentLabel[intent as Intent]}
            </button>
          ))}
        </div>
        {groups.length === 0 ? (
          <p className="mt-12 text-muted">
            Nothing matches. Widen the suburb or clear the search.
          </p>
        ) : (
          groups.map((group) => (
            <section key={group.intent} className="mt-10">
              <h2 className="font-serif text-3xl">
                {intentLabel[group.intent]}
              </h2>
              <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {group.items.map((listing) => (
                  <ListingCard key={listing.slug} listing={listing} />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </SiteFrame>
  );
}

export function HomesPage() {
  return (
    <Suspense>
      <HomesBook />
    </Suspense>
  );
}
