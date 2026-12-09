'use client';

import { cn } from '@saas/ui';
import { Bath, BedDouble, Heart, Ruler } from 'lucide-react';
import Link from 'next/link';
import { getAgent, intentLabel, priceLabel, type Listing } from './catalog';
import { useSavedHomes } from './saved-homes';

const badge: Record<Listing['intent'], string> = {
  sale: 'bg-night text-paper',
  rent: 'bg-orange text-white',
  lease: 'bg-orange-soft text-ink',
};

export function ListingCard({ listing }: { listing: Listing }) {
  const saved = useSavedHomes((state) => state.saved);
  const toggle = useSavedHomes((state) => state.toggleSaved);
  const on = saved.includes(listing.slug);
  const agent = getAgent(listing.agentId);

  return (
    <article className="overflow-hidden rounded-3xl bg-paper shadow-soft ring-1 ring-line">
      <div className="relative aspect-[4/3]">
        <img
          src={listing.images[0]}
          alt=""
          className="h-full w-full object-cover"
        />
        <Link
          href={`/homes/${listing.slug}`}
          className="absolute inset-0 z-10"
          aria-label={listing.title}
        />
        <span
          className={cn(
            'absolute left-3 top-3 z-20 rounded-full px-3 py-1 text-xs font-semibold',
            badge[listing.intent],
          )}
        >
          {intentLabel[listing.intent]}
        </span>
        <button
          type="button"
          aria-pressed={on}
          aria-label={on ? 'Remove saved home' : 'Save home'}
          className="tap absolute right-3 top-3 z-20 grid size-11 place-items-center rounded-full bg-paper text-ink shadow-soft"
          onClick={() => toggle(listing.slug)}
        >
          <Heart className={cn('size-4', on && 'fill-orange text-orange')} />
        </button>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-serif text-xl leading-tight">
            <Link
              href={`/homes/${listing.slug}`}
              className="hover:text-orange-deep"
            >
              {listing.title}
            </Link>
          </h3>
          <p className="shrink-0 text-sm font-semibold tabular-nums">
            {priceLabel(listing)}
          </p>
        </div>
        <p className="mt-1 text-sm text-muted">{listing.suburb}</p>
        <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
          <div className="inline-flex items-center gap-1">
            <BedDouble className="size-4" aria-hidden />
            <dd>{listing.beds > 0 ? `${listing.beds} bed` : 'Open plan'}</dd>
          </div>
          <div className="inline-flex items-center gap-1">
            <Bath className="size-4" aria-hidden />
            <dd>{listing.baths} bath</dd>
          </div>
          <div className="inline-flex items-center gap-1">
            <Ruler className="size-4" aria-hidden />
            <dd className="tabular-nums">{listing.sqm} m²</dd>
          </div>
        </dl>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm">
          <p>{agent.name}</p>
          <Link
            href={`/homes/${listing.slug}`}
            className="font-semibold text-orange-deep"
          >
            View
          </Link>
        </div>
      </div>
    </article>
  );
}
