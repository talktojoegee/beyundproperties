import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IPaymentGateway, PAYMENT_GATEWAY } from '@saas/backend-core';
import { BILLING_CURRENCY, BillingProvider } from '@saas/constants';
import {
  CheckoutSessionInput,
  CheckoutSessionResult,
  CreateCustomerInput,
  CreateSubscriptionInput,
  ParsedWebhookEvent,
  SubscriptionResult,
  SubscriptionStatus,
} from '@saas/domain-billing';
import Stripe from 'stripe';

@Injectable()
export class StripePaymentGateway implements IPaymentGateway {
  readonly provider = BillingProvider.Stripe;
  readonly enabled: boolean;
  private readonly stripe: Stripe | null;
  private readonly webhookSecret: string | undefined;
  private readonly logger = new Logger(StripePaymentGateway.name);

  constructor(private readonly configService: ConfigService) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    this.webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
    );
    this.enabled = Boolean(secretKey);
    this.stripe = secretKey ? new Stripe(secretKey) : null;
  }

  async createCustomer(input: CreateCustomerInput): Promise<{ id: string }> {
    const stripe = this.requireClient();
    const customer = await stripe.customers.create({
      email: input.email,
      name: input.name,
      metadata: {
        tenantId: input.tenantId,
        ...input.metadata,
      },
    });
    return { id: customer.id };
  }

  async createCheckoutSession(
    input: CheckoutSessionInput,
  ): Promise<CheckoutSessionResult> {
    const stripe = this.requireClient();

    const lineItem = input.stripePriceId
      ? { price: input.stripePriceId, quantity: 1 }
      : {
          price_data: {
            currency: input.currency,
            product_data: { name: input.addonName },
            unit_amount: Math.round(input.amount * 100),
            recurring: { interval: 'month' as const },
          },
          quantity: 1,
        };

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: input.customerId,
      line_items: [lineItem],
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: {
        tenantId: input.tenantId,
        addonSlug: input.addonSlug,
        termMonths: String(input.termMonths ?? 1),
      },
      subscription_data: {
        metadata: {
          tenantId: input.tenantId,
          addonSlug: input.addonSlug,
          termMonths: String(input.termMonths ?? 1),
        },
      },
    });

    return {
      provider: BillingProvider.Stripe,
      sessionId: session.id,
      url: session.url ?? '',
    };
  }

  async retrieveCompletedCheckout(
    sessionId: string,
  ): Promise<ParsedWebhookEvent | null> {
    const stripe = this.requireClient();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid' && session.status !== 'complete') {
      return null;
    }

    return {
      type: 'checkout.session.completed',
      provider: BillingProvider.Stripe,
      tenantId: session.metadata?.['tenantId'],
      addonSlug: session.metadata?.['addonSlug'],
      subscriptionId:
        typeof session.subscription === 'string'
          ? session.subscription
          : session.subscription?.id,
      customerId:
        typeof session.customer === 'string'
          ? session.customer
          : session.customer?.id,
      status: SubscriptionStatus.Active,
      termMonths: Number(session.metadata?.['termMonths']),
    };
  }

  async createSubscription(
    input: CreateSubscriptionInput,
  ): Promise<SubscriptionResult> {
    const stripe = this.requireClient();

    const items = input.stripePriceId
      ? [{ price: input.stripePriceId }]
      : [
          {
            price_data: {
              currency: input.currency,
              product_data: { name: input.addonSlug },
              unit_amount: Math.round(input.amount * 100),
              recurring: { interval: 'month' as const },
            },
          },
        ];

    const subscription = await stripe.subscriptions.create({
      customer: input.customerId,
      items: items as Stripe.SubscriptionCreateParams.Item[],
      metadata: {
        tenantId: input.tenantId,
        addonSlug: input.addonSlug,
      },
    });

    return { id: subscription.id, status: subscription.status };
  }

  async cancelSubscription(subscriptionId: string): Promise<void> {
    const stripe = this.requireClient();
    await stripe.subscriptions.cancel(subscriptionId);
  }

  parseWebhook(
    payload: Buffer | string,
    signature: string,
  ): ParsedWebhookEvent | null {
    if (!this.stripe || !this.webhookSecret) {
      return null;
    }

    try {
      const event = this.stripe.webhooks.constructEvent(
        payload,
        signature,
        this.webhookSecret,
      );

      const object = event.data.object as Stripe.Subscription & {
        metadata?: Record<string, string>;
      };

      const metadata = object.metadata ?? {};
      const base = {
        provider: BillingProvider.Stripe,
        tenantId: metadata['tenantId'],
        addonSlug: metadata['addonSlug'],
      };

      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object as Stripe.Checkout.Session;
          return {
            ...base,
            type: event.type,
            tenantId: session.metadata?.['tenantId'] ?? base.tenantId,
            addonSlug: session.metadata?.['addonSlug'] ?? base.addonSlug,
            subscriptionId:
              typeof session.subscription === 'string'
                ? session.subscription
                : session.subscription?.id,
            customerId:
              typeof session.customer === 'string'
                ? session.customer
                : session.customer?.id,
            status: SubscriptionStatus.Active,
          };
        }
        case 'customer.subscription.updated':
        case 'customer.subscription.created': {
          const subscription = object as Stripe.Subscription;
          return {
            ...base,
            type: event.type,
            tenantId: subscription.metadata?.['tenantId'] ?? base.tenantId,
            addonSlug: subscription.metadata?.['addonSlug'] ?? base.addonSlug,
            subscriptionId: subscription.id,
            customerId:
              typeof subscription.customer === 'string'
                ? subscription.customer
                : subscription.customer?.id,
            status: this.mapStripeStatus(subscription.status),
            currentPeriodEnd: this.getCurrentPeriodEnd(subscription),
          };
        }
        case 'customer.subscription.deleted': {
          const subscription = object as Stripe.Subscription;
          return {
            ...base,
            type: event.type,
            subscriptionId: subscription.id,
            tenantId: subscription.metadata?.['tenantId'] ?? base.tenantId,
            addonSlug: subscription.metadata?.['addonSlug'] ?? base.addonSlug,
            status: SubscriptionStatus.Cancelled,
          };
        }
        case 'invoice.payment_failed': {
          const invoice = event.data.object as Stripe.Invoice & {
            subscription?: string | Stripe.Subscription | null;
          };
          const subId =
            typeof invoice.subscription === 'string'
              ? invoice.subscription
              : invoice.subscription?.id;
          return {
            ...base,
            type: event.type,
            subscriptionId: subId,
            status: SubscriptionStatus.PastDue,
          };
        }
        default:
          this.logger.debug(`Unhandled Stripe event: ${event.type}`);
          return null;
      }
    } catch (error) {
      this.logger.warn(`Stripe webhook verification failed: ${error}`);
      return null;
    }
  }

  private mapStripeStatus(
    status: Stripe.Subscription.Status,
  ): SubscriptionStatus {
    const map: Record<Stripe.Subscription.Status, SubscriptionStatus> = {
      active: SubscriptionStatus.Active,
      trialing: SubscriptionStatus.Trialing,
      past_due: SubscriptionStatus.PastDue,
      canceled: SubscriptionStatus.Cancelled,
      unpaid: SubscriptionStatus.Unpaid,
      incomplete: SubscriptionStatus.Incomplete,
      incomplete_expired: SubscriptionStatus.Incomplete,
      paused: SubscriptionStatus.Unpaid,
    };
    return map[status] ?? SubscriptionStatus.Incomplete;
  }

  private getCurrentPeriodEnd(
    subscription: Stripe.Subscription,
  ): Date | undefined {
    const periodEnd = (
      subscription as Stripe.Subscription & { current_period_end?: number }
    ).current_period_end;

    return periodEnd ? new Date(periodEnd * 1000) : undefined;
  }

  private requireClient(): Stripe {
    if (!this.stripe) {
      throw new Error('Stripe is not configured');
    }
    return this.stripe;
  }
}

export const stripeGatewayProvider = {
  provide: PAYMENT_GATEWAY,
  useClass: StripePaymentGateway,
  multi: true,
};

// Default currency helper used by subscription service
export const STRIPE_DEFAULT_CURRENCY = BILLING_CURRENCY.STRIPE;
