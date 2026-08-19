'use client';

import type { PropertyListingType } from '@saas/types';
import { CurrencyDisplay } from '@saas/ui';
import { getListingPriceDisplay } from '../../lib/property-listing-utils';

export function ListingPriceDisplay({
  listingType,
  price,
  rentalPrice,
  currency = 'NGN',
  className,
  amountClassName,
  compact = false,
  emptyFallback,
}: {
  listingType: PropertyListingType;
  price: string | null;
  rentalPrice: string | null;
  currency?: string;
  className?: string;
  amountClassName?: string;
  compact?: boolean;
  emptyFallback?: string;
}) {
  const display = getListingPriceDisplay({
    listingType,
    price,
    rentalPrice,
  });

  if (!display.amount) {
    return (
      <span className={className ?? 'text-sm text-slate-500'}>
        {emptyFallback ?? display.emptyLabel}
      </span>
    );
  }

  if (compact) {
    return (
      <span className={className}>
        <CurrencyDisplay
          amount={display.amount}
          currency={currency}
          className={amountClassName ?? 'font-semibold text-slate-900 dark:text-slate-100'}
        />
        {display.period ? (
          <span className="text-xs text-slate-500">{display.period}</span>
        ) : null}
      </span>
    );
  }

  return (
    <div className={className}>
      <CurrencyDisplay
        amount={display.amount}
        currency={currency}
        className={amountClassName ?? 'font-semibold text-slate-900 dark:text-slate-100'}
      />
      {display.period ? (
        <p className="text-xs text-slate-500">{display.period}</p>
      ) : null}
    </div>
  );
}

export function ListingPriceDetail({
  listingType,
  price,
  rentalPrice,
  currency = 'NGN',
}: {
  listingType: PropertyListingType;
  price: string | null;
  rentalPrice: string | null;
  currency?: string;
}) {
  const display = getListingPriceDisplay({
    listingType,
    price,
    rentalPrice,
  });

  if (!display.amount) {
    return (
      <p className="text-sm text-slate-500">{display.emptyLabel}</p>
    );
  }

  return (
    <div>
      <p className="text-xs text-slate-500">{display.label}</p>
      <CurrencyDisplay
        amount={display.amount}
        currency={currency}
        className="text-lg font-semibold"
      />
      {display.period ? (
        <p className="text-xs text-slate-500">{display.period}</p>
      ) : null}
    </div>
  );
}
