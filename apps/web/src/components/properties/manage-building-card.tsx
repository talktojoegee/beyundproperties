'use client';

import type { BuildingInventoryItemDto } from '@saas/types';
import { Button, cn } from '@saas/ui';
import { Building2, Eye, Layers, MapPin } from 'lucide-react';
import Link from 'next/link';
import { listingStockPhotoForSlug } from '../../lib/listing-cover-image';
import { buildingHref, propertyHref } from '../../lib/property-utils';

export function ManageBuildingCard({
  building,
}: {
  building: BuildingInventoryItemDto;
}) {
  const cover = listingStockPhotoForSlug(
    building.propertySlug || building.propertyId,
  );
  const property = {
    id: building.propertyId,
    slug: building.propertySlug,
  };

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg dark:border-white/10 dark:bg-slate-900/70 dark:hover:border-white/20">
      <Link
        href={buildingHref(building.id)}
        className="relative block aspect-[16/10] overflow-hidden"
      >
        <img
          src={cover}
          alt=""
          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
        <div className="absolute left-3 top-3">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
            <Building2 className="h-3 w-3" />
            {building.unitCount} {building.unitCount === 1 ? 'unit' : 'units'}
          </span>
        </div>
        <p className="absolute bottom-3 left-3 right-3">
          <span className="block text-lg font-semibold text-white drop-shadow-sm">
            {building.name}
          </span>
          {building.floors != null ? (
            <span className="mt-0.5 flex items-center gap-1 text-sm text-white/90">
              <Layers className="h-3.5 w-3.5" />
              {building.floors} floors
              {building.yearBuilt ? ` · Built ${building.yearBuilt}` : ''}
            </span>
          ) : building.yearBuilt ? (
            <span className="mt-0.5 block text-sm text-white/90">
              Built {building.yearBuilt}
            </span>
          ) : null}
        </p>
      </Link>

      <div className="flex flex-1 items-center justify-between gap-3 p-4">
        <Link href={propertyHref(property)} className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="line-clamp-1">{building.propertyName}</span>
          </span>
          {building.propertyCode ? (
            <span className="mt-0.5 block text-xs text-slate-400">
              {building.propertyCode}
            </span>
          ) : null}
        </Link>
        <Link href={buildingHref(building.id)}>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 shrink-0 p-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            title="View building"
          >
            <Eye className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </article>
  );
}

export function ManageBuildingCardSkeleton() {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-slate-900/60',
      )}
    >
      <div className="aspect-[16/10] animate-pulse bg-slate-100 dark:bg-slate-800" />
      <div className="h-14 animate-pulse bg-slate-50 dark:bg-slate-800/50" />
    </div>
  );
}
