import {
  BillingProvider,
  CheckoutSessionInput,
  CheckoutSessionResult,
  CreateCustomerInput,
  CreateSubscriptionInput,
  ParsedWebhookEvent,
  SubscriptionResult,
} from '@saas/domain-billing';

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface IPaymentGateway {
  readonly provider: BillingProvider;
  readonly enabled: boolean;

  createCustomer(input: CreateCustomerInput): Promise<{ id: string }>;
  createCheckoutSession(
    input: CheckoutSessionInput,
  ): Promise<CheckoutSessionResult>;
  createSubscription(
    input: CreateSubscriptionInput,
  ): Promise<SubscriptionResult>;
  cancelSubscription(subscriptionId: string): Promise<void>;
  parseWebhook(
    payload: Buffer | string,
    signature: string,
  ): ParsedWebhookEvent | null;
}
