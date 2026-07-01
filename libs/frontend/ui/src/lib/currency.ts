export interface FormatCurrencyOptions {
  currency?: string;
  locale?: string;
  showSymbol?: boolean;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

export function formatCurrency(
  amount: number | string,
  options: FormatCurrencyOptions = {},
): string {
  const num = typeof amount === 'string' ? Number.parseFloat(amount) : amount;
  if (!Number.isFinite(num)) {
    if (options.showSymbol === false) {
      return '0';
    }
    return new Intl.NumberFormat(options.locale ?? 'en-NG', {
      style: 'currency',
      currency: options.currency ?? 'NGN',
      minimumFractionDigits: options.minimumFractionDigits ?? 0,
      maximumFractionDigits: options.maximumFractionDigits ?? 2,
    }).format(0);
  }

  const locale = options.locale ?? 'en-NG';
  const minimumFractionDigits = options.minimumFractionDigits ?? 0;
  const maximumFractionDigits = options.maximumFractionDigits ?? 2;

  if (options.showSymbol === false) {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits,
      maximumFractionDigits,
    }).format(num);
  }

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: options.currency ?? 'NGN',
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(num);
}

export function parseCurrencyInput(value: string): number {
  const cleaned = value.replace(/[^\d.-]/g, '');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatCurrencyInputValue(value: string): string {
  if (!value.trim()) {
    return '';
  }

  const parsed = parseCurrencyInput(value);
  return formatCurrency(parsed, {
    showSymbol: false,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}
