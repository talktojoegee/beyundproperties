'use client';

import type { PropertyListingSummaryDto } from '@saas/types';
import { Badge, Card, CardBody, cn, CurrencyDisplay } from '@saas/ui';
import { Building2, MapPin, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import {
  formatListingExpiry,
  getListingPriceDisplay,
  getListingStatusBadgeTone,
  getListingStatusLabel,
  getListingTypeLabel,
} from '../../lib/property-listing-utils';
import { resolveApiAssetUrl } from '../../lib/property-utils';
import { PropertyImageWatermark } from './property-image-watermark';

export function PropertyListingCard({
  listing,
}: {
  listing: PropertyListingSummaryDto;
}) {
  const location = [listing.city, listing.state].filter(Boolean).join(', ');
  const expiryLabel = formatListingExpiry(listing.expiresAt);
  const priceDisplay = getListingPriceDisplay(listing);
  const imageUrl = listing.primaryImageUrl
    ? resolveApiAssetUrl(listing.primaryImageUrl)
    : null;

  return (
    <Link
      href={`/dashboard/properties/listings/${listing.id}`}
      className="block h-full"
    >
      <Card
        className={cn(
          'h-full overflow-hidden transition hover:border-brand-300 hover:shadow-md dark:hover:border-brand-700',
          listing.isFeatured && 'ring-1 ring-amber-300 dark:ring-amber-700',
        )}
      >
        <div className="relative aspect-[16/10] bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
          {imageUrl ? (
            <>
              <Image
                src={imageUrl}
                alt={listing.title}
                fill
                unoptimized
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
              <PropertyImageWatermark size="sm" />
            </>
          ) : (
            <div className="flex h-full items-center justify-center">
              <Building2 className="h-12 w-12 text-slate-400" />
            </div>
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <Badge tone={getListingStatusBadgeTone(listing.status)}>
              {getListingStatusLabel(listing.status)}
            </Badge>
            {listing.isFeatured ? (
              <Badge tone="amber">
                <Star className="mr-1 h-3 w-3" />
                Featured
              </Badge>
            ) : null}
          </div>
        </div>
        <CardBody className="flex flex-col gap-3">
          <div>
            {listing.listingCode ? (
              <p className="text-xs font-medium text-slate-500">
                {listing.listingCode}
              </p>
            ) : null}
            <h3 className="mt-0.5 line-clamp-2 font-semibold text-slate-900 dark:text-slate-100">
              {listing.title}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {getListingTypeLabel(listing.listingType)} ·{' '}
              {listing.propertyName}
            </p>
          </div>

          {listing.estateName ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              <span className="font-medium text-slate-500">Estate:</span>{' '}
              {listing.estateName}
            </p>
          ) : null}

          {location ? (
            <p className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{location}</span>
            </p>
          ) : null}

          <div className="mt-auto flex flex-wrap items-end justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div>
              {priceDisplay.amount ? (
                <>
                  <CurrencyDisplay
                    amount={priceDisplay.amount}
                    currency={listing.currency}
                    className="font-semibold text-slate-900 dark:text-slate-100"
                  />
                  {priceDisplay.period ? (
                    <p className="text-xs text-slate-500">
                      {priceDisplay.period}
                    </p>
                  ) : null}
                </>
              ) : (
                <span className="text-sm text-slate-500">
                  {priceDisplay.emptyLabel}
                </span>
              )}
            </div>
            <div className="text-right text-xs text-slate-500">
              {listing.bedrooms != null ? (
                <p>
                  {listing.bedrooms} bed{listing.bedrooms === 1 ? '' : 's'}
                </p>
              ) : null}
              {expiryLabel ? <p>{expiryLabel}</p> : null}
            </div>
          </div>
        </CardBody>
      </Card>
    </Link>
  );
}
