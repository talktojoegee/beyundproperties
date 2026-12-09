'use client';

import type { PropertySummaryDto } from '@saas/types';
import { Badge, Button, cn, CurrencyDisplay } from '@saas/ui';
import { BedDouble, Building2, Eye, MapPin, Pencil } from 'lucide-react';
import Link from 'next/link';
import { listingStockPhotoForSlug } from '../../lib/listing-cover-image';
import {
  getStatusBadgeTone,
  getStatusLabel,
  propertyEditHref,
  propertyHref,
} from '../../lib/property-utils';

export function ManagePropertyCard({
  property,
  statusOptions,
  kindLabel,
  categoryLabel,
}: {
  property: PropertySummaryDto;
  statusOptions?: Array<{ slug: string; label: string; color?: string }>;
  kindLabel?: string;
  categoryLabel?: string;
}) {
  const location = [property.city, property.state].filter(Boolean).join(', ');
  const meta = [kindLabel, categoryLabel, property.estateName]
    .filter((value) => value && value !== '—')
    .join(' · ');
  const cover = listingStockPhotoForSlug(property.slug || property.id);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg dark:border-white/10 dark:bg-slate-900/70 dark:hover:border-white/20">
      <Link
        href={propertyHref(property)}
        className="relative block aspect-[16/10] overflow-hidden"
      >
        <img
          src={cover}
          alt=""
          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <Badge
            tone={getStatusBadgeTone(
              statusOptions?.find((item) => item.slug === property.status)
                ?.color,
            )}
            className="shadow-sm backdrop-blur-sm"
          >
            {getStatusLabel(property.status, statusOptions)}
          </Badge>
          {property.propertyCode ? (
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-slate-700 shadow-sm backdrop-blur-sm">
              {property.propertyCode}
            </span>
          ) : null}
        </div>
        {property.listingPrice ? (
          <p className="absolute bottom-3 left-3 text-lg font-semibold text-white drop-shadow-sm">
            <CurrencyDisplay amount={property.listingPrice} currency="NGN" />
          </p>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <Link
            href={propertyHref(property)}
            className="line-clamp-2 font-semibold leading-snug text-slate-900 transition hover:text-brand-600 dark:text-slate-50 dark:hover:text-brand-400"
          >
            {property.name}
          </Link>
          {location ? (
            <p className="mt-1 flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
              <MapPin className="h-3.5 w-3.5 shrink-0 opacity-70" />
              <span className="truncate">{location}</span>
            </p>
          ) : null}
          {meta ? (
            <p className="mt-1 line-clamp-1 text-xs text-slate-400">{meta}</p>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-white/5">
          <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
            {property.buildingCount > 0 ? (
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" />
                {property.buildingCount} bldg
              </span>
            ) : null}
            {property.unitCount > 0 ? (
              <span className="inline-flex items-center gap-1">
                <BedDouble className="h-3.5 w-3.5" />
                {property.unitCount} units
              </span>
            ) : null}
          </div>
          <div className="flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
            <Link href={propertyHref(property)}>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                title="View"
              >
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={propertyEditHref(property)}>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ManagePropertyCardSkeleton() {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-slate-900/60',
      )}
    >
      <div className="aspect-[16/10] animate-pulse bg-slate-100 dark:bg-slate-800" />
      <div className="space-y-3 p-4">
        <div className="h-5 w-3/4 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
        <div className="h-4 w-1/2 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
      </div>
    </div>
  );
}
