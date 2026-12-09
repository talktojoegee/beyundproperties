'use client';

import type { UnitDetailDto, UnitStatusDto } from '@saas/types';
import { Badge, Button, cn, formatCurrency } from '@saas/ui';
import { Building2, Eye, MapPin, UserRound } from 'lucide-react';
import Link from 'next/link';
import { listingStockPhotoForSlug } from '../../lib/listing-cover-image';
import {
  ENTITY_NAME_LINK_CLASS,
  buildingHref,
  propertyHref,
  propertyUnitHref,
  tenantProfileHref,
} from '../../lib/property-utils';

function unitStatusTone(status: UnitStatusDto): 'gray' | 'green' | 'amber' {
  switch (status) {
    case 'vacant':
      return 'green';
    case 'maintenance':
      return 'amber';
    default:
      return 'gray';
  }
}

function unitStatusLabel(status: UnitStatusDto): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function ManageUnitCard({ unit }: { unit: UnitDetailDto }) {
  const cover = listingStockPhotoForSlug(unit.propertySlug || unit.propertyId);
  const property = { id: unit.propertyId, slug: unit.propertySlug };
  const unitHref = propertyUnitHref(property, unit.id);
  const specs = [
    unit.bedrooms != null ? `${unit.bedrooms} bed` : null,
    unit.bathrooms ? `${unit.bathrooms} bath` : null,
    unit.sqft != null ? `${unit.sqft} sqft` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg dark:border-white/10 dark:bg-slate-900/70 dark:hover:border-white/20">
      <Link
        href={unitHref}
        className="relative block aspect-[16/10] overflow-hidden"
      >
        <img
          src={cover}
          alt=""
          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <Badge
            tone={unitStatusTone(unit.status)}
            className="capitalize shadow-sm backdrop-blur-sm"
          >
            {unitStatusLabel(unit.status)}
          </Badge>
          {unit.floor != null ? (
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
              Floor {unit.floor}
            </span>
          ) : null}
        </div>
        <p className="absolute bottom-3 left-3 right-3">
          <span className="block text-lg font-semibold text-white drop-shadow-sm">
            Unit {unit.unitNumber}
          </span>
          {unit.rentAmount ? (
            <span className="mt-0.5 block text-sm font-medium text-white/90">
              {formatCurrency(Number(unit.rentAmount))} / mo
            </span>
          ) : null}
        </p>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1">
          <Link
            href={buildingHref(unit.buildingId)}
            className={ENTITY_NAME_LINK_CLASS}
          >
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Building2 className="h-3.5 w-3.5 shrink-0 opacity-70" />
              {unit.buildingName}
            </span>
          </Link>
          <Link
            href={propertyHref(property)}
            className="flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 opacity-70" />
            <span className="line-clamp-1">{unit.propertyName}</span>
          </Link>
          {specs ? <p className="text-xs text-slate-400">{specs}</p> : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-white/5">
          {unit.currentLease ? (
            <Link
              href={tenantProfileHref(unit.currentLease.residentId)}
              className="inline-flex min-w-0 items-center gap-1.5 text-xs text-slate-600 hover:text-brand-600 dark:text-slate-300"
            >
              <UserRound className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{unit.currentLease.residentName}</span>
            </Link>
          ) : (
            <span className="text-xs text-slate-400">No tenant assigned</span>
          )}
          <Link href={unitHref}>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              title="View unit"
            >
              <Eye className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ManageUnitCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-slate-900/60">
      <div className="aspect-[16/10] animate-pulse bg-slate-100 dark:bg-slate-800" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-2/3 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
        <div className="h-4 w-1/2 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
      </div>
    </div>
  );
}
