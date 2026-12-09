import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BILLING_CURRENCY,
  BILLING_GRACE_DAYS,
  BillingProvider,
  ANALYTICS_EVENTS,
  addAddonBillingMonths,
  getAddonCheckoutAmount,
  getAddonPeriodStart,
  parseAddonBillingConfig,
  parseAddonBillingTermMonths,
} from '@saas/constants';
import { PrismaService } from '@saas/database';
import { PostHogService } from '@saas/analytics';
import {
  AddonSubscriptionSummary,
  CheckoutSessionResult,
  ParsedWebhookEvent,
  SubscriptionStatus,
} from '@saas/domain-billing';
import {
  AddonLifecycleService,
  AddonPeriodHistoryService,
} from '@saas/marketplace';
import { TransactionalEmailService } from '@saas/notifications';
import { CheckoutInput } from '@saas/validation';
import { BillingCustomerService } from './billing-customer.service';
import { PaymentGatewayRegistry } from './payment-gateway.registry';
import { StripePaymentGateway } from '../infrastructure/stripe-payment.gateway';
import { PaystackPaymentGateway } from '../infrastructure/paystack-payment.gateway';

@Injectable()
export class SubscriptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly gateways: PaymentGatewayRegistry,
    private readonly billingCustomers: BillingCustomerService,
    private readonly addonLifecycle: AddonLifecycleService,
    private readonly periods: AddonPeriodHistoryService,
    private readonly transactionalEmail: TransactionalEmailService,
    private readonly analytics: PostHogService,
  ) {}

  listProviders() {
    return this.gateways.listProviders();
  }

  async listSubscriptions(
    tenantId: string,
  ): Promise<AddonSubscriptionSummary[]> {
    const rows = await this.prisma.addonSubscription.findMany({
      where: { tenantId },
      include: {
        tenantAddon: { include: { addon: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => ({
      id: row.id,
      addonSlug: row.tenantAddon.addon.slug,
      addonName: row.tenantAddon.addon.name,
      provider: row.provider as BillingProvider,
      status: row.status as SubscriptionStatus,
      externalSubscriptionId: row.externalSubscriptionId,
      currentPeriodEnd: row.currentPeriodEnd?.toISOString() ?? null,
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
    }));
  }

  async createCheckout(
    tenantId: string,
    email: string,
    input: CheckoutInput,
    actorUserId?: string,
  ): Promise<CheckoutSessionResult> {
    const addon = await this.prisma.addon.findUnique({
      where: { slug: input.addonSlug },
    });

    if (!addon) {
      throw new NotFoundException(`Addon "${input.addonSlug}" not found`);
    }

    const price = Number(addon.price);
    if (price <= 0) {
      throw new BadRequestException(
        'This addon is free — use marketplace activate instead',
      );
    }

    const tenantAddon = await this.prisma.tenantAddon.findFirst({
      where: { tenantId, addon: { slug: input.addonSlug } },
    });

    if (!tenantAddon) {
      throw new BadRequestException(
        `Install addon "${input.addonSlug}" before checkout`,
      );
    }

    const provider = input.provider
      ? (input.provider as BillingProvider)
      : this.gateways.resolve().provider;

    const gateway = this.gateways.get(provider);
    const billingCustomer = await this.billingCustomers.getOrCreate(
      tenantId,
      email,
      provider,
    );

    const metadata = (addon.metadata as Record<string, string>) ?? {};
    const billing = parseAddonBillingConfig(
      addon.metadata as Record<string, unknown>,
    );
    const termMonths = parseAddonBillingTermMonths(input.termMonths);
    const checkoutAmount = getAddonCheckoutAmount(price, billing, termMonths);
    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:4300',
    );
    const currency =
      provider === BillingProvider.Paystack
        ? BILLING_CURRENCY.PAYSTACK
        : BILLING_CURRENCY.STRIPE;

    const session = await gateway.createCheckoutSession({
      customerId: billingCustomer.externalCustomerId,
      email,
      tenantId,
      addonSlug: addon.slug,
      addonName: addon.name,
      amount: checkoutAmount,
      currency,
      successUrl:
        input.successUrl ??
        `${appUrl}/dashboard/marketplace?checkout=success&addon=${addon.slug}`,
      cancelUrl:
        input.cancelUrl ??
        `${appUrl}/dashboard/marketplace?checkout=cancelled&addon=${addon.slug}`,
      stripePriceId: metadata['stripePriceId'],
      paystackPlanCode: metadata['paystackPlanCode'],
      termMonths,
    });

    await this.prisma.addonSubscription.upsert({
      where: { tenantAddonId: tenantAddon.id },
      create: {
        tenantId,
        tenantAddonId: tenantAddon.id,
        billingCustomerId: billingCustomer.id,
        provider,
        externalReference: session.reference ?? session.sessionId,
        status: 'incomplete',
        pendingTermMonths: termMonths,
        pendingActorUserId: actorUserId ?? null,
      },
      update: {
        provider,
        externalReference: session.reference ?? session.sessionId,
        status: 'incomplete',
        pendingTermMonths: termMonths,
        pendingActorUserId: actorUserId ?? null,
      },
    });

    if (provider === BillingProvider.Paystack) {
      const publicKey = this.configService.get<string>('PAYSTACK_PUBLIC_KEY');
      this.analytics.capture({
        distinctId: actorUserId ?? `tenant:${tenantId}`,
        event: ANALYTICS_EVENTS.CHECKOUT_STARTED,
        tenantId,
        properties: {
          addon_slug: addon.slug,
          addon_name: addon.name,
          provider,
          amount: checkoutAmount,
          currency,
          term_months: termMonths,
        },
      });
      return {
        ...session,
        publicKey,
        email,
        amount: checkoutAmount,
        currency,
      };
    }

    this.analytics.capture({
      distinctId: actorUserId ?? `tenant:${tenantId}`,
      event: ANALYTICS_EVENTS.CHECKOUT_STARTED,
      tenantId,
      properties: {
        addon_slug: addon.slug,
        addon_name: addon.name,
        provider,
        amount: checkoutAmount,
        currency,
        term_months: termMonths,
      },
    });

    return session;
  }

  async syncCheckoutCompletion(tenantId: string, addonSlug: string) {
    const subscription = await this.prisma.addonSubscription.findFirst({
      where: {
        tenantId,
        tenantAddon: { addon: { slug: addonSlug } },
      },
    });

    if (!subscription) {
      throw new NotFoundException(
        `No subscription found for addon "${addonSlug}"`,
      );
    }

    if (
      subscription.status === SubscriptionStatus.Active ||
      subscription.status === SubscriptionStatus.Trialing
    ) {
      await this.addonLifecycle.activate(tenantId, addonSlug, {
        skipBillingCheck: true,
      });
      this.analytics.capture({
        distinctId: `tenant:${tenantId}`,
        event: ANALYTICS_EVENTS.CHECKOUT_COMPLETED,
        tenantId,
        properties: {
          addon_slug: addonSlug,
          status: subscription.status,
        },
      });
      return {
        addonSlug,
        status: subscription.status,
        activated: true,
      };
    }

    if (
      subscription.provider === BillingProvider.Paystack &&
      subscription.externalReference
    ) {
      const gateway = this.gateways.get(BillingProvider.Paystack);
      if ('verifyTransaction' in gateway) {
        const event = await (
          gateway as PaystackPaymentGateway
        ).verifyTransaction(subscription.externalReference);

        if (event) {
          await this.handleWebhookEvent(event);
          return {
            addonSlug,
            status: event.status ?? SubscriptionStatus.Active,
            activated: true,
          };
        }
      }
    }

    if (
      subscription.provider === BillingProvider.Stripe &&
      subscription.externalReference
    ) {
      const gateway = this.gateways.get(BillingProvider.Stripe);
      if ('retrieveCompletedCheckout' in gateway) {
        const event = await (
          gateway as StripePaymentGateway
        ).retrieveCompletedCheckout(subscription.externalReference);

        if (event) {
          await this.handleWebhookEvent(event);
          return {
            addonSlug,
            status: event.status ?? SubscriptionStatus.Active,
            activated: true,
          };
        }
      }
    }

    return {
      addonSlug,
      status: subscription.status,
      activated: false,
    };
  }

  async cancelSubscription(tenantId: string, addonSlug: string) {
    const subscription = await this.findSubscription(tenantId, addonSlug);
    const gateway = this.gateways.get(subscription.provider as BillingProvider);

    if (subscription.externalSubscriptionId) {
      await gateway.cancelSubscription(subscription.externalSubscriptionId);
    }

    await this.prisma.addonSubscription.update({
      where: { id: subscription.id },
      data: {
        status: 'cancelled',
        cancelAtPeriodEnd: true,
      },
    });

    await this.addonLifecycle.markCancelled(tenantId, addonSlug);

    this.analytics.capture({
      distinctId: `tenant:${tenantId}`,
      event: ANALYTICS_EVENTS.SUBSCRIPTION_CANCELLED,
      tenantId,
      properties: {
        addon_slug: addonSlug,
        provider: subscription.provider,
      },
    });

    return { message: 'Subscription cancelled' };
  }

  async handleWebhookEvent(event: ParsedWebhookEvent): Promise<void> {
    if (!event.tenantId || !event.addonSlug) {
      return;
    }

    const tenantAddon = await this.prisma.tenantAddon.findFirst({
      where: {
        tenantId: event.tenantId,
        addon: { slug: event.addonSlug },
      },
      include: { addon: true },
    });

    if (!tenantAddon) {
      return;
    }

    const subscription = await this.prisma.addonSubscription.findUnique({
      where: { tenantAddonId: tenantAddon.id },
      include: {
        billingCustomer: { select: { email: true } },
      },
    });

    if (subscription) {
      const termMonths = parseAddonBillingTermMonths(
        event.termMonths ?? subscription.pendingTermMonths,
      );
      const start = getAddonPeriodStart(subscription.currentPeriodEnd);
      const isPaidEvent =
        event.type === 'charge.success' ||
        event.type === 'checkout.session.completed';
      const nextPeriodEnd =
        event.currentPeriodEnd ??
        (isPaidEvent
          ? addAddonBillingMonths(start, termMonths)
          : subscription.currentPeriodEnd);
      const hadActivePeriod = Boolean(
        subscription.currentPeriodEnd &&
          subscription.currentPeriodEnd.getTime() > Date.now(),
      );
      const checkoutTrigger =
        this.transactionalEmail.resolveAddonCheckoutTrigger({
          tenantAddon: {
            status: tenantAddon.status,
            trialEndsAt: tenantAddon.trialEndsAt,
            graceEndsAt: tenantAddon.graceEndsAt,
            currentPeriodEnd: subscription.currentPeriodEnd,
          },
          subscriptionCurrentPeriodEnd: subscription.currentPeriodEnd,
          hadActivePeriod,
        });
      const actor = await this.resolvePeriodActor(
        subscription.pendingActorUserId,
        subscription.billingCustomer.email,
      );

      await this.prisma.addonSubscription.update({
        where: { id: subscription.id },
        data: {
          externalSubscriptionId:
            event.subscriptionId ?? subscription.externalSubscriptionId,
          externalReference: event.reference ?? subscription.externalReference,
          status: event.status ?? subscription.status,
          currentPeriodStart: isPaidEvent
            ? start
            : subscription.currentPeriodStart,
          currentPeriodEnd: nextPeriodEnd,
          pendingTermMonths: null,
          pendingActorUserId: null,
        },
      });

      if (isPaidEvent && nextPeriodEnd) {
        await this.periods.record({
          tenantId: event.tenantId,
          tenantAddonId: tenantAddon.id,
          addonSubscriptionId: subscription.id,
          source: hadActivePeriod ? 'renew' : 'checkout',
          startsAt: start,
          endsAt: nextPeriodEnd,
          actor,
          note: hadActivePeriod
            ? 'Subscription renewed'
            : 'Subscription started',
        });

        await this.addonLifecycle.activate(event.tenantId, event.addonSlug, {
          skipBillingCheck: true,
        });

        const amount = await this.transactionalEmail.resolveCheckoutAmount(
          tenantAddon.addon.metadata,
          Number(tenantAddon.addon.price),
          termMonths,
        );

        void this.transactionalEmail
          .sendAddonSubscriptionConfirmation({
            tenantId: event.tenantId,
            tenantAddonId: tenantAddon.id,
            addonSubscriptionId: subscription.id,
            addonSlug: tenantAddon.addon.slug,
            addonName: tenantAddon.addon.name,
            termMonths,
            amount,
            periodStart: start,
            periodEnd: nextPeriodEnd,
            recipientEmail: actor?.email ?? subscription.billingCustomer.email,
            recipientName: actor?.name ?? null,
            triggerKey: checkoutTrigger,
          })
          .catch(() => undefined);

        return;
      }
    }

    if (
      event.type === 'checkout.session.completed' ||
      event.type === 'charge.success'
    ) {
      await this.addonLifecycle.activate(event.tenantId, event.addonSlug, {
        skipBillingCheck: true,
      });
      return;
    }

    switch (event.status) {
      case SubscriptionStatus.Active:
      case SubscriptionStatus.Trialing:
        await this.addonLifecycle.activate(event.tenantId, event.addonSlug, {
          skipBillingCheck: true,
        });
        break;
      case SubscriptionStatus.PastDue:
      case SubscriptionStatus.Unpaid:
        await this.addonLifecycle.enterGracePeriod(
          event.tenantId,
          event.addonSlug,
          BILLING_GRACE_DAYS,
        );
        break;
      case SubscriptionStatus.Cancelled:
        await this.addonLifecycle.markCancelled(
          event.tenantId,
          event.addonSlug,
        );
        break;
      default:
        break;
    }
  }

  private async findSubscription(tenantId: string, addonSlug: string) {
    const subscription = await this.prisma.addonSubscription.findFirst({
      where: {
        tenantId,
        tenantAddon: { addon: { slug: addonSlug } },
      },
    });

    if (!subscription) {
      throw new NotFoundException(
        `No subscription found for addon "${addonSlug}"`,
      );
    }

    return subscription;
  }

  private async resolvePeriodActor(
    userId: string | null,
    fallbackEmail: string | null,
  ) {
    if (userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, firstName: true, lastName: true },
      });
      if (user) {
        const name = [user.firstName, user.lastName]
          .filter(Boolean)
          .join(' ')
          .trim();
        return {
          userId: user.id,
          email: user.email,
          name: name || user.email,
        };
      }
    }

    if (!fallbackEmail) {
      return null;
    }

    return { email: fallbackEmail, name: fallbackEmail };
  }
}
