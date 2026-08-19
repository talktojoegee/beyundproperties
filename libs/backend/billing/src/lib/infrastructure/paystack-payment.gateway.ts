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
import { createHmac, timingSafeEqual } from 'crypto';

interface PaystackResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

@Injectable()
export class PaystackPaymentGateway implements IPaymentGateway {
  readonly provider = BillingProvider.Paystack;
  readonly enabled: boolean;
  private readonly secretKey: string | undefined;
  private readonly webhookSecret: string | undefined;
  private readonly logger = new Logger(PaystackPaymentGateway.name);
  private readonly baseUrl = 'https://api.paystack.co';

  constructor(private readonly configService: ConfigService) {
    this.secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY');
    this.webhookSecret = this.configService.get<string>(
      'PAYSTACK_WEBHOOK_SECRET',
    );
    this.enabled = Boolean(this.secretKey);
  }

  async createCustomer(input: CreateCustomerInput): Promise<{ id: string }> {
    const response = await this.request<{
      customer_code: string;
      email: string;
    }>('/customer', {
      method: 'POST',
      body: JSON.stringify({
        email: input.email,
        first_name: input.name,
        metadata: {
          tenantId: input.tenantId,
          ...input.metadata,
        },
      }),
    });

    return { id: response.customer_code };
  }

  async createCheckoutSession(
    input: CheckoutSessionInput,
  ): Promise<CheckoutSessionResult> {
    const amountInMinor = Math.round(input.amount * 100);

    const response = await this.request<{
      reference: string;
      access_code: string;
      authorization_url: string;
    }>('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email: input.email,
        amount: amountInMinor,
        currency: input.currency.toUpperCase(),
        metadata: {
          tenantId: input.tenantId,
          addonSlug: input.addonSlug,
          termMonths: String(input.termMonths ?? 1),
          custom_fields: [
            {
              display_name: 'Addon',
              variable_name: 'addon_slug',
              value: input.addonSlug,
            },
            {
              display_name: 'Billing period',
              variable_name: 'term_months',
              value: String(input.termMonths ?? 1),
            },
          ],
        },
      }),
    });

    return {
      provider: BillingProvider.Paystack,
      sessionId: response.reference,
      url: response.authorization_url,
      reference: response.reference,
      accessCode: response.access_code,
    };
  }

  async verifyTransaction(reference: string): Promise<ParsedWebhookEvent | null> {
    const response = await this.request<{
      status: string;
      reference: string;
      metadata?: Record<string, string>;
      customer?: { customer_code?: string };
      paid_at?: string;
    }>(`/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
    });

    if (response.status !== 'success') {
      return null;
    }

    const metadata = response.metadata ?? {};
    return {
      provider: BillingProvider.Paystack,
      type: 'charge.success',
      tenantId: metadata['tenantId'],
      addonSlug: metadata['addonSlug'],
      reference: response.reference,
      customerId: response.customer?.customer_code,
      status: SubscriptionStatus.Active,
      termMonths: Number(metadata['termMonths']),
    };
  }

  async createSubscription(
    input: CreateSubscriptionInput,
  ): Promise<SubscriptionResult> {
    const planCode =
      input.paystackPlanCode ??
      (await this.ensurePlan(input.addonSlug, input.amount, input.currency));

    const response = await this.request<{
      subscription_code: string;
      email_token: string;
      status: string;
    }>('/subscription', {
      method: 'POST',
      body: JSON.stringify({
        customer: input.customerId,
        plan: planCode,
      }),
    });

    return {
      id: response.subscription_code,
      status: response.status,
      authorizationUrl: undefined,
    };
  }

  async cancelSubscription(subscriptionId: string): Promise<void> {
    await this.request(`/subscription/disable`, {
      method: 'POST',
      body: JSON.stringify({ code: subscriptionId, token: subscriptionId }),
    });
  }

  parseWebhook(
    payload: Buffer | string,
    signature: string,
  ): ParsedWebhookEvent | null {
    if (!this.webhookSecret) {
      return null;
    }

    const body =
      typeof payload === 'string' ? payload : payload.toString('utf8');
    const hash = createHmac('sha512', this.webhookSecret)
      .update(body)
      .digest('hex');

    try {
      const signatureBuffer = Buffer.from(signature);
      const hashBuffer = Buffer.from(hash);
      if (
        signatureBuffer.length !== hashBuffer.length ||
        !timingSafeEqual(signatureBuffer, hashBuffer)
      ) {
        return null;
      }
    } catch {
      return null;
    }

    const event = JSON.parse(body) as {
      event: string;
      data: {
        reference?: string;
        subscription_code?: string;
        customer?: { customer_code?: string };
        metadata?: Record<string, string>;
        paid_at?: string;
        status?: string;
      };
    };

    const metadata = event.data.metadata ?? {};
    const tenantId = metadata['tenantId'];
    const addonSlug = metadata['addonSlug'];

    switch (event.event) {
      case 'charge.success':
        return {
          provider: BillingProvider.Paystack,
          type: event.event,
          tenantId,
          addonSlug,
          reference: event.data.reference,
          subscriptionId: event.data.subscription_code,
          customerId: event.data.customer?.customer_code,
          status: SubscriptionStatus.Active,
          termMonths: Number(metadata['termMonths']),
        };
      case 'subscription.create':
        return {
          provider: BillingProvider.Paystack,
          type: event.event,
          tenantId,
          addonSlug,
          subscriptionId: event.data.subscription_code,
          customerId: event.data.customer?.customer_code,
          status: SubscriptionStatus.Active,
        };
      case 'subscription.disable':
      case 'subscription.not_renew':
        return {
          provider: BillingProvider.Paystack,
          type: event.event,
          tenantId,
          addonSlug,
          subscriptionId: event.data.subscription_code,
          status: SubscriptionStatus.Cancelled,
        };
      case 'invoice.payment_failed':
        return {
          provider: BillingProvider.Paystack,
          type: event.event,
          tenantId,
          addonSlug,
          subscriptionId: event.data.subscription_code,
          status: SubscriptionStatus.PastDue,
        };
      default:
        this.logger.debug(`Unhandled Paystack event: ${event.event}`);
        return null;
    }
  }

  private async ensurePlan(
    addonSlug: string,
    amount: number,
    currency: string,
  ): Promise<string> {
    const planName = `addon-${addonSlug}`;
    const amountInMinor = Math.round(amount * 100);

    const response = await this.request<{ plan_code: string }>('/plan', {
      method: 'POST',
      body: JSON.stringify({
        name: planName,
        amount: amountInMinor,
        interval: 'monthly',
        currency: currency.toUpperCase(),
      }),
    });

    return response.plan_code;
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    if (!this.secretKey) {
      throw new Error('Paystack is not configured');
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });

    const json = (await response.json()) as PaystackResponse<T>;
    if (!response.ok || !json.status) {
      throw new Error(json.message || 'Paystack API request failed');
    }

    return json.data;
  }
}

export const paystackGatewayProvider = {
  provide: PAYMENT_GATEWAY,
  useClass: PaystackPaymentGateway,
  multi: true,
};

export const PAYSTACK_DEFAULT_CURRENCY = BILLING_CURRENCY.PAYSTACK;
