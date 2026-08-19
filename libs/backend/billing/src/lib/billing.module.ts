import { Module } from '@nestjs/common';
import { NotificationsModule } from '@saas/notifications';
import { BillingCustomerService } from './application/billing-customer.service';
import { PaymentGatewayRegistry } from './application/payment-gateway.registry';
import { SubscriptionService } from './application/subscription.service';
import {
  paystackGatewayProvider,
  PaystackPaymentGateway,
} from './infrastructure/paystack-payment.gateway';
import {
  stripeGatewayProvider,
  StripePaymentGateway,
} from './infrastructure/stripe-payment.gateway';
import { BillingController } from './presentation/billing.controller';
import { WebhooksController } from './presentation/webhooks.controller';

@Module({
  imports: [NotificationsModule],
  controllers: [BillingController, WebhooksController],
  providers: [
    StripePaymentGateway,
    PaystackPaymentGateway,
    stripeGatewayProvider,
    paystackGatewayProvider,
    PaymentGatewayRegistry,
    BillingCustomerService,
    SubscriptionService,
  ],
  exports: [SubscriptionService, PaymentGatewayRegistry],
})
export class BillingModule {}
