'use client';

import type { ReactNode } from 'react';
import {
  usePropertyCategoryOptionsAll,
  usePropertyKindOptionsAll,
  usePropertyStatusOptions,
} from '@saas/hooks';
import type { PropertyDetailDto, PropertyListingType } from '@saas/types';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  CurrencyDisplay,
} from '@saas/ui';
import { Building2, MapPin } from 'lucide-react';
import { PropertyImageCarousel } from './property-image-carousel';
import { ListingPriceDetail } from './listing-price-display';
import {
  getStatusBadgeTone,
  getStatusLabel,
} from '../../lib/property-utils';
import { toListingPriceAmount } from '../../lib/property-listing-utils';

function getLookupLabel(
  slug: string | null,
  options: Array<{ slug: string; label: string }> | undefined,
): string {
  if (!slug) {
    return '—';
  }
  return options?.find((option) => option.slug === slug)?.label ?? slug;
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-medium text-slate-800 dark:text-slate-100">
        {value}
      </p>
    </div>
  );
}

export function PropertyListingPropertyPreview({
  property,
  isLoading,
  listingType,
  listingPrice,
  listingRentalPrice,
}: {
  property?: PropertyDetailDto;
  isLoading?: boolean;
  listingType?: PropertyListingType;
  listingPrice?: number;
  listingRentalPrice?: number;
}) {
  const { data: kindOptions } = usePropertyKindOptionsAll();
  const { data: categoryOptions } = usePropertyCategoryOptionsAll();
  const { data: statuses } = usePropertyStatusOptions();

  if (isLoading) {
    return (
      <Card className="h-fit xl:sticky xl:top-6">
        <CardBody className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">Loading property...</p>
        </CardBody>
      </Card>
    );
  }

  if (!property) {
    return (
      <Card className="h-fit xl:sticky xl:top-6">
        <CardBody className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
            <Building2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-slate-500">
            Select a property to preview photos and details here.
          </p>
        </CardBody>
      </Card>
    );
  }

  const location = [property.city, property.state].filter(Boolean).join(', ');

  return (
    <div className="space-y-5 xl:sticky xl:top-6">
      <Card>
        <CardHeader title="Property photos" />
        <CardBody>
          <PropertyImageCarousel images={property.images} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Property overview" />
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {property.propertyCode ? (
              <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {property.propertyCode}
              </span>
            ) : null}
            <Badge tone={getStatusBadgeTone(
              statuses?.find((item) => item.slug === property.status)?.color,
            )}>
              {getStatusLabel(property.status, statuses)}
            </Badge>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {property.name}
          </h3>
          {property.estateName ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Estate: {property.estateName}
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <DetailRow
              label="Type"
              value={getLookupLabel(property.kind, kindOptions)}
            />
            <DetailRow
              label="Category"
              value={getLookupLabel(property.category, categoryOptions)}
            />
          </div>
        </CardBody>
      </Card>

      {location ? (
        <Card>
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-600" />
                Location
              </span>
            }
          />
          <CardBody>
            <p className="text-sm text-slate-700 dark:text-slate-300">{location}</p>
            {property.addressLine1 ? (
              <p className="mt-1 text-sm text-slate-500">{property.addressLine1}</p>
            ) : null}
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Pricing & specs" />
        <CardBody className="space-y-4">
          {listingType ? (
            <div className="rounded-lg border border-brand-100 bg-brand-50/50 p-3 dark:border-brand-900/40 dark:bg-brand-950/20">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-brand-600">
                Listing price preview
              </p>
              <ListingPriceDetail
                listingType={listingType}
                price={toListingPriceAmount(listingPrice)}
                rentalPrice={toListingPriceAmount(listingRentalPrice)}
              />
            </div>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <DetailRow
              label="Property listing price"
              value={
                property.listingPrice ? (
                  <CurrencyDisplay amount={property.listingPrice} currency="NGN" />
                ) : (
                  '—'
                )
              }
            />
            <DetailRow
              label="Property rental price"
              value={
                property.rentalPrice ? (
                  <>
                    <CurrencyDisplay amount={property.rentalPrice} currency="NGN" />
                    <span className="text-xs text-slate-500"> /month</span>
                  </>
                ) : (
                  '—'
                )
              }
            />
            <DetailRow label="Bedrooms" value={property.bedrooms ?? '—'} />
            <DetailRow label="Bathrooms" value={property.bathrooms ?? '—'} />
            <DetailRow label="Area (sqft)" value={property.areaSqft ?? '—'} />
            <DetailRow label="Year built" value={property.yearBuilt ?? '—'} />
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
