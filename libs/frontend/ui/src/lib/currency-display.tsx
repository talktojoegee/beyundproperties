import { FormatCurrencyOptions, formatCurrency } from './currency';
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
  ...options
}: CurrencyDisplayProps) {
  const resolved = amount ?? value;

  return (
    <span className={cn('tabular-nums', className)}>
      {formatCurrency(resolved ?? 0, options)}
      {suffix}
    </span>
  );
}
