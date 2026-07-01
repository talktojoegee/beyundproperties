export enum BillingProvider {
  Stripe = 'stripe',
  Paystack = 'paystack',
}

export const BILLING_GRACE_DAYS = 7;

export const BILLING_CURRENCY = {
  STRIPE: 'usd',
  PAYSTACK: 'ngn',
} as const;
