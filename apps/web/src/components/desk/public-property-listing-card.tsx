'use client';

import type { PublicPropertyListingCardDto } from '@saas/types';
import { cn, CurrencyDisplay } from '@saas/ui';
import { BedDouble, MapPin, Star } from 'lucide-react';
import Link from 'next/link';
import { listingDetailHref } from '../../lib/listings-public-url';
import {
  getListingPriceDisplay,
  getListingTypeLabel,
} from '../../lib/property-listing-utils';
import { ListingCoverImage } from './listing-cover-image';

const TYPE_BADGE: Record<PublicPropertyListingCardDto['listingType'], string> =
  {
    sale: 'bg-night text-paper',
    rent: 'bg-orange text-white',
    lease: 'bg-orange-soft text-orange-deep',
  };

export function PublicPropertyListingCard({
  listing,
}: {
  listing: PublicPropertyListingCardDto;
}) {
  const location = [listing.city, listing.state].filter(Boolean).join(', ');
  const priceDisplay = getListingPriceDisplay(listing);

  return (
    <article
      className={cn(
        'overflow-hidden rounded-3xl bg-paper shadow-soft ring-1 ring-line',
        listing.isFeatured && 'ring-orange/30',
      )}
    >
      <div className="relative aspect-[4/3]">
        <ListingCoverImage
          slug={listing.slug}
          primaryImageUrl={listing.primaryImageUrl}
          title={listing.title}
        />
        <Link
          href={listingDetailHref(listing.slug)}
          className="absolute inset-0 z-10"
          aria-label={listing.title}
        />
        <span
          className={cn(
            'absolute left-3 top-3 z-20 rounded-full px-3 py-1 text-xs font-semibold',
            TYPE_BADGE[listing.listingType],
          )}
        >
          {getListingTypeLabel(listing.listingType)}
        </span>
        {listing.isFeatured ? (
          <span className="absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full bg-paper px-3 py-1 text-xs font-semibold text-ink shadow-soft">
            <Star className="size-3 fill-orange text-orange" />
            Featured
          </span>
        ) : null}
      </div>
      <div className="space-y-2 p-4">
        {listing.tenantName ? (
          <p className="text-xs font-semibold tracking-wide text-orange uppercase">
            {listing.tenantName}
          </p>
        ) : null}
        <h3 className="font-serif text-xl leading-tight">
          <Link
            href={listingDetailHref(listing.slug)}
            className="hover:text-orange-deep"
          >
            {listing.title}
          </Link>
        </h3>
        {listing.headline ? (
          <p className="line-clamp-2 text-sm text-muted">{listing.headline}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3 text-sm text-ink-soft">
          {location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" />
              {location}
            </span>
          ) : null}
          {listing.bedrooms != null ? (
            <span className="inline-flex items-center gap-1">
              <BedDouble className="size-3.5" />
              {listing.bedrooms} bed
            </span>
          ) : null}
        </div>
        {priceDisplay.amount ? (
          <div>
            <CurrencyDisplay
              amount={priceDisplay.amount}
              currency={listing.currency}
              className="font-semibold text-ink"
            />
            {priceDisplay.period ? (
              <p className="text-xs text-muted">{priceDisplay.period}</p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted">{priceDisplay.emptyLabel}</p>
        )}
      </div>
    </article>
  );
}
