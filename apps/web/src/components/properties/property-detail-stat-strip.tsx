'use client';

import { cn, CurrencyDisplay } from '@saas/ui';
import { Bath, BedDouble, Calendar, Ruler, Tag } from 'lucide-react';
import type { ReactNode } from 'react';

function StatTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex min-w-[7.5rem] flex-1 flex-col gap-1 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/60">
      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
        {icon}
        <span className="text-[11px] font-semibold uppercase tracking-wide">
          {label}
        </span>
      </div>
      <div className="text-sm font-semibold text-slate-900 dark:text-slate-50">
        {value}
      </div>
    </div>
  );
}

export function PropertyDetailStatStrip({
  className,
  bedrooms,
  bathrooms,
  areaSqft,
  yearBuilt,
  listingPrice,
  rentalPrice,
}: {
  className?: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  areaSqft?: number | null;
  yearBuilt?: number | null;
  listingPrice?: number | null;
  rentalPrice?: number | null;
}) {
  const tiles: Array<{
    key: string;
    icon: ReactNode;
    label: string;
    value: ReactNode;
  }> = [];

  if (listingPrice != null && listingPrice > 0) {
    tiles.push({
      key: 'listing',
      icon: <Tag className="h-3.5 w-3.5" />,
      label: 'Listing',
      value: <CurrencyDisplay amount={listingPrice} currency="NGN" />,
    });
  }
  if (rentalPrice != null && rentalPrice > 0) {
    tiles.push({
      key: 'rental',
      icon: <Tag className="h-3.5 w-3.5" />,
      label: 'Rent / mo',
      value: <CurrencyDisplay amount={rentalPrice} currency="NGN" />,
    });
  }
  if (bedrooms != null) {
    tiles.push({
      key: 'beds',
      icon: <BedDouble className="h-3.5 w-3.5" />,
      label: 'Beds',
      value: bedrooms,
    });
  }
  if (bathrooms != null) {
    tiles.push({
      key: 'baths',
      icon: <Bath className="h-3.5 w-3.5" />,
      label: 'Baths',
      value: bathrooms,
    });
  }
  if (areaSqft != null) {
    tiles.push({
      key: 'area',
      icon: <Ruler className="h-3.5 w-3.5" />,
      label: 'Sq ft',
      value: areaSqft.toLocaleString(),
    });
  }
  if (yearBuilt != null) {
    tiles.push({
      key: 'year',
      icon: <Calendar className="h-3.5 w-3.5" />,
      label: 'Built',
      value: yearBuilt,
    });
  }

  if (tiles.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        '-mt-6 flex gap-3 overflow-x-auto pb-1 scrollbar-thin',
        className,
      )}
    >
      {tiles.map((tile) => (
        <StatTile
          key={tile.key}
          icon={tile.icon}
          label={tile.label}
          value={tile.value}
        />
      ))}
    </div>
  );
}
