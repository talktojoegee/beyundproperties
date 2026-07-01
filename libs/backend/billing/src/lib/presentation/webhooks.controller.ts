import { Controller, Headers, Post, RawBodyRequest, Req } from '@nestjs/common';
import { Public } from '@saas/backend-core';
import { BillingProvider } from '@saas/constants';
import { SkipTenant } from '@saas/tenancy';
import { Request } from 'express';
import { PaymentGatewayRegistry } from '../application/payment-gateway.registry';
import { SubscriptionService } from '../application/subscription.service';

@Controller('webhooks')
@Public()
@SkipTenant()
export class WebhooksController {
  constructor(
    private readonly gateways: PaymentGatewayRegistry,
    private readonly subscriptions: SubscriptionService,
  ) {}

  @Post('stripe')
  async stripe(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    return this.processWebhook(BillingProvider.Stripe, req.rawBody, signature);
  }

  @Post('paystack')
  async paystack(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-paystack-signature') signature: string,
  ) {
    return this.processWebhook(
      BillingProvider.Paystack,
      req.rawBody,
      signature,
    );
  }

  private async processWebhook(
    provider: BillingProvider,
    rawBody: Buffer | undefined,
    signature: string,
  ) {
    if (!rawBody || !signature) {
      return { received: false };
    }

    const gateway = this.gateways.get(provider);
    const event = gateway.parseWebhook(rawBody, signature);
    if (!event) {
      return { received: false };
    }

    await this.subscriptions.handleWebhookEvent(event);
    return { received: true, type: event.type };
  }
}
