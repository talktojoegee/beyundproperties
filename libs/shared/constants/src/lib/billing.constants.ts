export enum BillingProvider {
  Stripe = 'stripe',
  Paystack = 'paystack',
}

export const BILLING_GRACE_DAYS = 7;

export const BILLING_CURRENCY = {
  STRIPE: 'usd',
  PAYSTACK: 'ngn',
} as const;

export const PLATFORM_CURRENCY_CODES = ['NGN', 'USD', 'GBP', 'EUR'] as const;

export type PlatformCurrencyCode = (typeof PLATFORM_CURRENCY_CODES)[number];

export const PLATFORM_CURRENCIES: Record<
  PlatformCurrencyCode,
  { code: PlatformCurrencyCode; symbol: string; name: string; locale: string }
> = {
  NGN: { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', locale: 'en-NG' },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'en-IE' },
};

export const DEFAULT_PLATFORM_CURRENCY: PlatformCurrencyCode = 'NGN';

export function isPlatformCurrencyCode(
  value: unknown,
): value is PlatformCurrencyCode {
  return PLATFORM_CURRENCY_CODES.includes(String(value) as PlatformCurrencyCode);
}

export function parsePlatformCurrency(
  value: unknown,
  fallback: PlatformCurrencyCode = DEFAULT_PLATFORM_CURRENCY,
): PlatformCurrencyCode {
  return isPlatformCurrencyCode(value) ? value : fallback;
}

export function getPlatformCurrency(
  code?: string | null,
): (typeof PLATFORM_CURRENCIES)[PlatformCurrencyCode] {
  return PLATFORM_CURRENCIES[parsePlatformCurrency(code)];
}
