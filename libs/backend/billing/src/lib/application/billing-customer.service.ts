import { Injectable } from '@nestjs/common';
import { BillingProvider } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { CreateCustomerInput } from '@saas/domain-billing';
import { PaymentGatewayRegistry } from './payment-gateway.registry';

@Injectable()
export class BillingCustomerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateways: PaymentGatewayRegistry,
  ) {}

  async getOrCreate(
    tenantId: string,
    email: string,
    provider: BillingProvider,
    name?: string,
  ) {
    const existing = await this.prisma.billingCustomer.findUnique({
      where: {
        tenantId_provider: { tenantId, provider },
      },
    });

    if (existing) {
      return existing;
    }

    const gateway = this.gateways.get(provider);
    const external = await gateway.createCustomer({
      email,
      name,
      tenantId,
      metadata: { tenantId },
    } satisfies CreateCustomerInput);

    return this.prisma.billingCustomer.create({
      data: {
        tenantId,
        provider,
        email,
        externalCustomerId: external.id,
      },
    });
  }
}
