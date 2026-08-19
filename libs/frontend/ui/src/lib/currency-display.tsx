'use client';

import { FormatCurrencyOptions, formatCurrency } from './currency';
import { usePlatformCurrency } from './currency-context';
import { cn } from './utils';

export interface CurrencyDisplayProps extends FormatCurrencyOptions {
  /** Primary amount prop */
  amount?: number | string | null;
  /** Alias for amount — used in several CRM views */
  value?: number | string | null;
  className?: string;
  suffix?: string;
}

export function CurrencyDisplay({
  amount,
  value,
  className,
  suffix,
  currency,
  ...options
}: CurrencyDisplayProps) {
  const resolved = amount ?? value;
  const platformCurrency = usePlatformCurrency();

  return (
    <span className={cn('tabular-nums', className)}>
      {formatCurrency(resolved ?? 0, {
        ...options,
        currency: currency ?? platformCurrency,
      })}
      {suffix}
    </span>
  );
}
