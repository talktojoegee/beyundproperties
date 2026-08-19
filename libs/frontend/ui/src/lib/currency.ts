export interface FormatCurrencyOptions {
  currency?: string;
  locale?: string;
  showSymbol?: boolean;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  compact?: boolean;
}

const CURRENCY_LOCALES: Record<string, string> = {
  NGN: 'en-NG',
  USD: 'en-US',
  GBP: 'en-GB',
  EUR: 'en-IE',
};

const CURRENCY_SYMBOLS: Record<string, string> = {
  NGN: '₦',
  USD: '$',
  GBP: '£',
  EUR: '€',
};

let defaultCurrency = 'NGN';
let defaultLocale = 'en-NG';

export function getDefaultCurrency() {
  return defaultCurrency;
}

export function getCurrencySymbol(code?: string | null) {
  const next = (code || defaultCurrency).toUpperCase();
  return CURRENCY_SYMBOLS[next] ?? next;
}

export function getDefaultCurrencySymbol() {
  return getCurrencySymbol(defaultCurrency);
}

export function getDefaultCurrencyLocale(code = defaultCurrency) {
  return CURRENCY_LOCALES[code] ?? 'en-NG';
}

export function configureDefaultCurrency(code: string, locale?: string) {
  const next = (code || 'NGN').toUpperCase();
  defaultCurrency = next;
  defaultLocale = locale ?? getDefaultCurrencyLocale(next);
}

export function formatCurrency(
  amount: number | string,
  options: FormatCurrencyOptions = {},
): string {
  const currency = (options.currency ?? defaultCurrency).toUpperCase();
  const locale = options.locale ?? getDefaultCurrencyLocale(currency);
  const num = typeof amount === 'string' ? Number.parseFloat(amount) : amount;
  if (!Number.isFinite(num)) {
    if (options.showSymbol === false) {
      return '0';
    }
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: options.minimumFractionDigits ?? 0,
      maximumFractionDigits: options.maximumFractionDigits ?? 2,
    }).format(0);
  }

  const minimumFractionDigits = options.minimumFractionDigits ?? 0;
  const maximumFractionDigits = options.maximumFractionDigits ?? 2;

  if (options.compact && Math.abs(num) >= 10_000) {
    const symbol = CURRENCY_SYMBOLS[currency] ?? `${currency} `;
    if (Math.abs(num) >= 1_000_000) {
      return `${symbol}${(num / 1_000_000).toFixed(1)}m`;
    }
    return `${symbol}${(num / 1_000).toFixed(1)}k`;
  }

  if (options.showSymbol === false) {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits,
      maximumFractionDigits,
    }).format(num);
  }

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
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
