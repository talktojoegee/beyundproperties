'use client';

import type { PropertyDetailDto, PropertyStatusOptionDto } from '@saas/types';
import { Badge, Button } from '@saas/ui';
import { ChevronRight, MapPin, Pencil } from 'lucide-react';
import Link from 'next/link';
import { listingStockPhotoForSlug } from '../../lib/listing-cover-image';
import {
  getStatusBadgeTone,
  getStatusLabel,
  propertyEditHref,
} from '../../lib/property-utils';
import { PropertyImageCarousel } from './property-image-carousel';

export function PropertyDetailHero({
  property,
  statuses,
  kindLabel,
  categoryLabel,
  toolbar,
}: {
  property: PropertyDetailDto;
  statuses?: PropertyStatusOptionDto[];
  kindLabel?: string;
  categoryLabel?: string;
  toolbar?: React.ReactNode;
}) {
  const statusMeta = statuses?.find((s) => s.slug === property.status);
  const location = [property.city, property.state, property.country]
    .filter(Boolean)
    .join(', ');
  const slug = property.slug || property.id;
  const hasImages = property.images.length > 0;
  const fallbackSrc = listingStockPhotoForSlug(slug);

  return (
    <section className="relative overflow-hidden rounded-[1.75rem] border border-slate-200/80 shadow-lg dark:border-white/10">
      <div className="relative aspect-[16/10] max-h-[28rem] w-full sm:aspect-[21/9]">
        {hasImages ? (
          <PropertyImageCarousel
            images={property.images}
            variant="hero"
            className="absolute inset-0 h-full w-full"
            name={property.name}
          />
        ) : (
          <img
            src={fallbackSrc}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/10" />
        <div className="absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
          <nav
            aria-label="Breadcrumb"
            className="pointer-events-auto flex flex-wrap items-center gap-1 text-sm text-white/80"
          >
            <Link
              href="/dashboard/properties/manage"
              className="transition hover:text-white"
            >
              Portfolio
            </Link>
            <ChevronRight className="h-4 w-4 opacity-70" />
            <span className="text-white">{property.name}</span>
          </nav>
          {toolbar ? (
            <div className="pointer-events-auto flex flex-wrap gap-2">
              {toolbar}
            </div>
          ) : null}
        </div>
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone={getStatusBadgeTone(statusMeta?.color)}
              className="shadow-md backdrop-blur-sm"
            >
              {getStatusLabel(property.status, statuses)}
            </Badge>
            {property.propertyCode ? (
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white backdrop-blur-sm">
                {property.propertyCode}
              </span>
            ) : null}
            {kindLabel ? (
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white/95 backdrop-blur-sm">
                {kindLabel}
              </span>
            ) : null}
            {categoryLabel ? (
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white/95 backdrop-blur-sm">
                {categoryLabel}
              </span>
            ) : null}
          </div>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-tight text-white sm:text-4xl md:text-5xl">
            {property.name}
          </h1>
          {location || property.addressLine1 ? (
            <p className="mt-2 flex max-w-2xl items-start gap-2 text-sm text-white/85 sm:text-base">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {[property.addressLine1, location].filter(Boolean).join(' · ')}
              </span>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function PropertyDetailHeroEditLink({
  property,
}: {
  property: { id: string; slug?: string | null };
}) {
  return (
    <Link href={propertyEditHref(property)}>
      <Button
        size="sm"
        variant="outline"
        className="border-white/40 bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 hover:text-white"
      >
        <Pencil className="h-4 w-4" />
        Edit
      </Button>
    </Link>
  );
}
