'use client';

import { InputHTMLAttributes, forwardRef, useState } from 'react';
import { formatCurrencyInputValue, parseCurrencyInput } from './currency';
import { cn } from './utils';

export interface CurrencyInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value?: number | string;
  onValueChange?: (value: number) => void;
  currencySymbol?: string;
}

export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  (
    {
      className,
      value,
      onValueChange,
      onBlur,
      currencySymbol = '$',
      placeholder = '0',
      ...props
    },
    ref,
  ) => {
    const [displayValue, setDisplayValue] = useState(() =>
      value === undefined || value === ''
        ? ''
        : formatCurrencyInputValue(String(value)),
    );

    return (
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          {currencySymbol}
        </span>
        <input
          ref={ref}
          inputMode="decimal"
          placeholder={placeholder}
          value={displayValue}
          onChange={(event) => {
            const next = formatCurrencyInputValue(event.target.value);
            setDisplayValue(next);
            onValueChange?.(parseCurrencyInput(next));
          }}
          onBlur={(event) => {
            if (displayValue) {
              setDisplayValue(formatCurrencyInputValue(displayValue));
            }
            onBlur?.(event);
          }}
          className={cn(
            'flex h-10 w-full rounded-lg border border-border bg-card pl-7 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
            className,
          )}
          {...props}
        />
      </div>
    );
  },
);
CurrencyInput.displayName = 'CurrencyInput';
