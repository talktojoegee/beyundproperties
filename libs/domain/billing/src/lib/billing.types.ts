import { BillingProvider } from '@saas/constants';

export { BillingProvider };

export enum SubscriptionStatus {
  Incomplete = 'incomplete',
  Trialing = 'trialing',
  Active = 'active',
  PastDue = 'past_due',
  Grace = 'grace',
  Cancelled = 'cancelled',
  Unpaid = 'unpaid',
}

export interface CreateCustomerInput {
  email: string;
  name?: string;
  tenantId: string;
  metadata?: Record<string, string>;
}

export interface CheckoutSessionInput {
  customerId: string;
  email: string;
  tenantId: string;
  addonSlug: string;
  addonName: string;
  amount: number;
  currency: string;
  successUrl: string;
  cancelUrl: string;
  stripePriceId?: string;
  paystackPlanCode?: string;
  termMonths?: number;
}

export interface CheckoutSessionResult {
  provider: BillingProvider;
  sessionId: string;
  url: string;
  reference?: string;
  /** Paystack inline popup — from /transaction/initialize */
  accessCode?: string;
  /** Paystack public key for inline popup */
  publicKey?: string;
  email?: string;
  amount?: number;
  currency?: string;
}

export interface CreateSubscriptionInput {
  customerId: string;
  email: string;
  tenantId: string;
  addonSlug: string;
  amount: number;
  currency: string;
  stripePriceId?: string;
  paystackPlanCode?: string;
}

export interface SubscriptionResult {
  id: string;
  authorizationUrl?: string;
  status?: string;
}

export interface ParsedWebhookEvent {
  provider: BillingProvider;
  type: string;
  tenantId?: string;
  addonSlug?: string;
  customerId?: string;
  subscriptionId?: string;
  reference?: string;
  status?: SubscriptionStatus;
  currentPeriodEnd?: Date;
  termMonths?: number;
}

export interface AddonSubscriptionSummary {
  id: string;
  addonSlug: string;
  addonName: string;
  provider: BillingProvider;
  status: SubscriptionStatus;
  externalSubscriptionId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

export interface BillingProviderInfo {
  provider: BillingProvider;
  name: string;
  enabled: boolean;
}
