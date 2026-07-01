import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IPaymentGateway, PAYMENT_GATEWAY } from '@saas/backend-core';
import { BillingProvider, BillingProviderInfo } from '@saas/domain-billing';

@Injectable()
export class PaymentGatewayRegistry {
  private readonly logger = new Logger(PaymentGatewayRegistry.name);
  private readonly gateways = new Map<BillingProvider, IPaymentGateway>();

  constructor(
    private readonly configService: ConfigService,
    @Inject(PAYMENT_GATEWAY)
    gateways: IPaymentGateway[],
  ) {
    const gatewayList = Array.isArray(gateways)
      ? gateways
      : gateways
        ? [gateways]
        : [];

    for (const gateway of gatewayList) {
      if (gateway.enabled) {
        this.gateways.set(gateway.provider, gateway);
        this.logger.log(`Payment gateway enabled: ${gateway.provider}`);
      }
    }
  }

  get(provider: BillingProvider): IPaymentGateway {
    const gateway = this.gateways.get(provider);
    if (!gateway) {
      throw new BadRequestException(
        `Payment provider "${provider}" is not configured`,
      );
    }
    return gateway;
  }

  resolve(provider?: BillingProvider): IPaymentGateway {
    if (provider) {
      return this.get(provider);
    }

    const configuredDefault = this.configService.get<string>(
      'BILLING_DEFAULT_PROVIDER',
      'stripe',
    ) as BillingProvider;

    if (this.gateways.has(configuredDefault)) {
      return this.get(configuredDefault);
    }

    return this.get(this.getFirstAvailable());
  }

  private getFirstAvailable(): BillingProvider {
    const configured = [...this.gateways.keys()];
    if (configured.length === 0) {
      throw new BadRequestException('No payment providers are configured');
    }
    return configured[0]!;
  }

  listProviders(): BillingProviderInfo[] {
    return [
      {
        provider: BillingProvider.Stripe,
        name: 'Stripe',
        enabled: this.gateways.has(BillingProvider.Stripe),
      },
      {
        provider: BillingProvider.Paystack,
        name: 'Paystack',
        enabled: this.gateways.has(BillingProvider.Paystack),
      },
    ];
  }
}
