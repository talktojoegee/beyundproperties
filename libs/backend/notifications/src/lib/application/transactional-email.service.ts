import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BILLING_CURRENCY,
  EmailTriggerKey,
  getAddonCheckoutAmount,
  isExpiredAddonEntitlement,
  isReadableAddonEntitlement,
  parseAddonBillingConfig,
} from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import { EmailService } from '@saas/auth';
import {
  formatEmailCurrency,
  formatEmailDate,
  renderEmailTemplate,
  termLabelFromMonths,
} from './email-template-renderer.service';
import { EmailTemplateService } from './email-template.service';

export interface AddonSubscriptionEmailContext {
  tenantId: string;
  tenantAddonId: string;
  addonSubscriptionId: string;
  addonSlug: string;
  addonName: string;
  termMonths: number;
  termLabel?: string;
  amount: number;
  currency?: string;
  periodStart: Date;
  periodEnd: Date;
  recipientEmail: string;
  recipientName?: string | null;
  triggerKey: EmailTriggerKey;
}

@Injectable()
export class TransactionalEmailService {
  private readonly logger = new Logger(TransactionalEmailService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
    private readonly templates: EmailTemplateService,
  ) {}

  resolveAddonCheckoutTrigger(input: {
    tenantAddon: {
      status: string;
      trialEndsAt: Date | null;
      graceEndsAt: Date | null;
      currentPeriodEnd?: Date | null;
    };
    subscriptionCurrentPeriodEnd: Date | null;
    hadActivePeriod: boolean;
  }): EmailTriggerKey {
    if (input.hadActivePeriod) {
      return 'addon_extend';
    }

    const entitlement = {
      status: input.tenantAddon.status,
      trialEndsAt: input.tenantAddon.trialEndsAt,
      graceEndsAt: input.tenantAddon.graceEndsAt,
      currentPeriodEnd:
        input.subscriptionCurrentPeriodEnd ??
        input.tenantAddon.currentPeriodEnd ??
        null,
    };

    if (isExpiredAddonEntitlement(entitlement)) {
      return 'addon_renew';
    }

    if (
      input.tenantAddon.status === 'trial' ||
      !isReadableAddonEntitlement(entitlement)
    ) {
      return 'addon_subscribe';
    }

    return 'addon_subscribe';
  }

  async sendAddonSubscriptionConfirmation(
    context: AddonSubscriptionEmailContext,
  ): Promise<void> {
    const automation = await this.prisma.emailAutomation.findUnique({
      where: { triggerKey: context.triggerKey as never },
      include: { template: true },
    });

    if (!automation?.isActive) {
      this.logger.debug(
        `Skipping addon email — automation disabled for ${context.triggerKey}`,
      );
      await this.logDelivery({
        triggerKey: context.triggerKey,
        tenantId: context.tenantId,
        recipientEmail: context.recipientEmail,
        recipientName: context.recipientName,
        subject: '',
        status: 'skipped',
        idempotencyKey: this.idempotencyKey(context),
        metadata: { reason: 'automation_disabled' },
      });
      return;
    }

    const template = automation.template;
    if (!template.isActive) {
      await this.logDelivery({
        templateId: template.id,
        triggerKey: context.triggerKey,
        tenantId: context.tenantId,
        recipientEmail: context.recipientEmail,
        recipientName: context.recipientName,
        subject: '',
        status: 'skipped',
        idempotencyKey: this.idempotencyKey(context),
        metadata: { reason: 'template_inactive' },
      });
      return;
    }

    const idempotencyKey = this.idempotencyKey(context);
    const existing = await this.prisma.emailDeliveryLog.findUnique({
      where: { idempotencyKey },
      select: { id: true, status: true },
    });

    if (existing?.status === 'sent') {
      this.logger.debug(`Skipping duplicate addon email ${idempotencyKey}`);
      return;
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: context.tenantId },
      select: { name: true, slug: true },
    });

    const variables = this.buildAddonVariables(
      context,
      tenant?.name ?? 'Workspace',
    );
    const rendered = renderEmailTemplate(
      template.subject,
      template.htmlBody,
      template.textBody,
      variables,
    );

    try {
      if (automation.delayMinutes > 0) {
        await new Promise((resolve) =>
          setTimeout(resolve, automation.delayMinutes * 60_000),
        );
      }

      await this.emailService.send({
        to: context.recipientEmail,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });

      await this.logDelivery({
        templateId: template.id,
        triggerKey: context.triggerKey,
        tenantId: context.tenantId,
        recipientEmail: context.recipientEmail,
        recipientName: context.recipientName,
        subject: rendered.subject,
        status: 'sent',
        idempotencyKey,
        metadata: {
          addonSlug: context.addonSlug,
          termMonths: context.termMonths,
          amount: context.amount,
        },
        sentAt: new Date(),
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown email delivery error';
      this.logger.error(
        `Failed to send addon subscription email to ${context.recipientEmail}: ${message}`,
      );

      await this.logDelivery({
        templateId: template.id,
        triggerKey: context.triggerKey,
        tenantId: context.tenantId,
        recipientEmail: context.recipientEmail,
        recipientName: context.recipientName,
        subject: rendered.subject,
        status: 'failed',
        idempotencyKey,
        errorMessage: message,
        metadata: { addonSlug: context.addonSlug },
      });
    }
  }

  private buildAddonVariables(
    context: AddonSubscriptionEmailContext,
    tenantName: string,
  ): Record<string, string> {
    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:4300',
    );
    const appName = this.configService.get<string>(
      'MAILTRAP_FROM_NAME',
      'Workspace Engine',
    );
    const supportEmail = this.configService.get<string>(
      'MAILTRAP_FROM_EMAIL',
      'support@example.com',
    );

    return {
      customerName: context.recipientName?.trim() || context.recipientEmail,
      customerEmail: context.recipientEmail,
      tenantName,
      addonName: context.addonName,
      addonSlug: context.addonSlug,
      termMonths: String(context.termMonths),
      termLabel: context.termLabel ?? termLabelFromMonths(context.termMonths),
      amountFormatted:
        context.amount <= 0 && context.triggerKey === 'addon_admin_extend'
          ? 'Complimentary extension'
          : formatEmailCurrency(
              context.amount,
              context.currency ?? BILLING_CURRENCY.PAYSTACK,
            ),
      periodStart: formatEmailDate(context.periodStart),
      periodEnd: formatEmailDate(context.periodEnd),
      actionLabel: this.templates.actionLabelForTrigger(context.triggerKey),
      dashboardUrl: `${appUrl}/dashboard`,
      marketplaceUrl: `${appUrl}/dashboard/marketplace`,
      appName,
      supportEmail,
    };
  }

  private idempotencyKey(context: AddonSubscriptionEmailContext): string {
    return [
      'addon-email',
      context.addonSubscriptionId,
      context.triggerKey,
      context.periodStart.toISOString(),
    ].join(':');
  }

  private async logDelivery(input: {
    templateId?: string;
    triggerKey?: EmailTriggerKey;
    tenantId?: string;
    recipientEmail: string;
    recipientName?: string | null;
    subject: string;
    status: 'sent' | 'failed' | 'skipped';
    idempotencyKey?: string;
    errorMessage?: string;
    metadata?: Prisma.InputJsonValue;
    sentAt?: Date;
  }) {
    if (input.idempotencyKey) {
      await this.prisma.emailDeliveryLog.upsert({
        where: { idempotencyKey: input.idempotencyKey },
        create: {
          templateId: input.templateId ?? null,
          triggerKey: (input.triggerKey ?? null) as never,
          tenantId: input.tenantId ?? null,
          recipientEmail: input.recipientEmail,
          recipientName: input.recipientName ?? null,
          subject: input.subject || '(skipped)',
          status: input.status,
          idempotencyKey: input.idempotencyKey,
          errorMessage: input.errorMessage ?? null,
          metadata: input.metadata ?? {},
          sentAt: input.sentAt ?? null,
        },
        update: {
          status: input.status,
          subject: input.subject || '(skipped)',
          errorMessage: input.errorMessage ?? null,
          metadata: input.metadata ?? {},
          sentAt: input.sentAt ?? null,
        },
      });
      return;
    }

    await this.prisma.emailDeliveryLog.create({
      data: {
        templateId: input.templateId ?? null,
        triggerKey: (input.triggerKey ?? null) as never,
        tenantId: input.tenantId ?? null,
        recipientEmail: input.recipientEmail,
        recipientName: input.recipientName ?? null,
        subject: input.subject || '(skipped)',
        status: input.status,
        errorMessage: input.errorMessage ?? null,
        metadata: input.metadata ?? {},
        sentAt: input.sentAt ?? null,
      },
    });
  }

  async resolveCheckoutAmount(
    addonMetadata: unknown,
    basePrice: number,
    termMonths: number,
  ): Promise<number> {
    const billing = parseAddonBillingConfig(
      (addonMetadata as Record<string, unknown>) ?? {},
    );
    return getAddonCheckoutAmount(basePrice, billing, termMonths);
  }
}
