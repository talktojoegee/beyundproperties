import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  buildTenancyReminderEmailHtml,
  buildTenancyReminderEmailText,
  EmailService,
} from '@saas/auth';
import { BulkSmsService } from '@saas/addon-bulk-sms';
import { ADDON_SLUGS, formatNigeriaFriendlyDate } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { AddonEntitlementService } from '@saas/marketplace';
import { SendTenantReminderInput } from '@saas/validation';
import { SmsCreditService } from './sms-credit.service';
import { TenancySettingsService } from './tenancy-settings.service';

function applyTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(
    /\{\{(\w+)\}\}/g,
    (_, key: string) => vars[key] ?? '',
  );
}

@Injectable()
export class TenancyReminderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: TenancySettingsService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
    private readonly entitlements: AddonEntitlementService,
    private readonly smsCredits: SmsCreditService,
    private readonly bulkSms: BulkSmsService,
  ) {}

  async sendResidentReminder(
    tenantId: string,
    residentId: string,
    input: SendTenantReminderInput,
  ) {
    const resident = await this.prisma.resident.findFirst({
      where: { id: residentId, tenantId, deletedAt: null },
    });

    if (!resident) {
      throw new NotFoundException('Tenant not found');
    }

    const workspace = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { name: true },
    });
    const workspaceName = workspace?.name?.trim() || 'Property Management';
    const appName =
      this.configService.get<string>('MAILTRAP_FROM_NAME')?.trim() ||
      'Workspace Engine';

    const lease = input.leaseId
      ? await this.prisma.lease.findFirst({
          where: {
            id: input.leaseId,
            residentId,
            tenantId,
            deletedAt: null,
          },
          include: {
            unit: { select: { unitNumber: true } },
            payments: {
              where: { deletedAt: null },
              select: { type: true, amount: true },
            },
          },
        })
      : await this.prisma.lease.findFirst({
          where: {
            residentId,
            tenantId,
            deletedAt: null,
            status: { in: ['active', 'draft', 'expired'] },
          },
          orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
          include: {
            unit: { select: { unitNumber: true } },
            payments: {
              where: { deletedAt: null },
              select: { type: true, amount: true },
            },
          },
        });

    if (!lease) {
      throw new BadRequestException(
        'No lease found for this tenant. Create a lease before sending reminders.',
      );
    }

    const settings = await this.settings.getSettings(tenantId);
    let rentPaid = 0;
    let depositPaid = 0;
    for (const payment of lease.payments) {
      const amount = Number(payment.amount.toString());
      if (payment.type === 'deposit') {
        depositPaid += amount;
      } else {
        rentPaid += amount;
      }
    }
    const rentAmount = Number(lease.rentAmount.toString());
    const balanceDue = Math.max(0, rentAmount - rentPaid).toFixed(2);
    const tenantName = `${resident.firstName} ${resident.lastName}`.trim();

    const vars: Record<string, string> = {
      tenantName,
      propertyUnit: lease.unit.unitNumber,
      startDate: formatNigeriaFriendlyDate(lease.startDate),
      endDate: formatNigeriaFriendlyDate(lease.endDate),
      rentAmount: rentAmount.toLocaleString('en-NG'),
      depositAmount: Number(
        lease.depositAmount?.toString() ?? 0,
      ).toLocaleString('en-NG'),
      balanceDue: Number(balanceDue).toLocaleString('en-NG'),
      depositPaid: depositPaid.toLocaleString('en-NG'),
      rentPaid: rentPaid.toLocaleString('en-NG'),
    };

    const templates = this.resolveTemplates(settings, input.type);
    const channel = input.channel ?? 'email';
    const emailSubject = applyTemplate(templates.emailSubject, vars);
    const emailBody = applyTemplate(templates.emailBody, vars);
    const smsBody = applyTemplate(templates.smsBody, vars);

    const result = {
      emailSent: false,
      smsQueued: false,
      smsSent: false,
      channel,
      type: input.type,
      toEmail: resident.email,
      toPhone: resident.phone,
      previewSubject: emailSubject,
      previewBody: emailBody,
      previewSms: smsBody,
    };

    if (channel === 'sms' || channel === 'both') {
      await this.assertCanSendSms(tenantId, smsBody);
      if (!resident.phone?.trim() && channel === 'sms') {
        throw new BadRequestException(
          'This tenant has no phone number on file.',
        );
      }
    }

    if (channel === 'email' || channel === 'both') {
      if (!resident.email?.trim()) {
        throw new BadRequestException(
          'This tenant has no email address on file.',
        );
      }

      const headline = this.resolveHeadline(input.type, vars);
      const meta = this.resolveMeta(input.type, vars);
      const html = buildTenancyReminderEmailHtml({
        workspaceName,
        appName,
        recipientName: tenantName,
        subjectLabel: this.resolveSubjectLabel(input.type),
        headline,
        bodyText: emailBody,
        meta,
      });
      const text = buildTenancyReminderEmailText({
        workspaceName,
        appName,
        recipientName: tenantName,
        subjectLabel: this.resolveSubjectLabel(input.type),
        headline,
        bodyText: emailBody,
        meta,
      });

      await this.emailService.send({
        to: resident.email.trim(),
        subject: emailSubject,
        text,
        html,
      });
      result.emailSent = true;
    }

    if ((channel === 'sms' || channel === 'both') && resident.phone?.trim()) {
      await this.bulkSms.sendSingleSms(
        tenantId,
        resident.phone.trim(),
        smsBody,
        input.senderId,
      );
      result.smsQueued = true;
      result.smsSent = true;
    }

    return result;
  }

  private async assertCanSendSms(tenantId: string, message?: string) {
    const hasBulkSms = await this.entitlements.hasReadableAddon(
      tenantId,
      ADDON_SLUGS.BULK_SMS,
    );
    if (!hasBulkSms) {
      throw new BadRequestException(
        'Bulk SMS addon is required to send SMS. Install the free Bulk SMS addon from the marketplace, then top up your SMS wallet.',
      );
    }

    const hasBalance = message
      ? await this.smsCredits.hasSufficientBalanceForMessage(tenantId, message)
      : await this.smsCredits.hasSufficientBalance(tenantId, 1);
    if (!hasBalance) {
      throw new BadRequestException(
        'Insufficient SMS wallet balance. Top up via Bulk SMS → Wallet before sending messages.',
      );
    }
  }

  private resolveSubjectLabel(type: SendTenantReminderInput['type']) {
    if (type === 'renewal') return 'Lease renewal';
    if (type === 'welcome') return 'Welcome';
    return 'Rent reminder';
  }

  private resolveHeadline(
    type: SendTenantReminderInput['type'],
    vars: Record<string, string>,
  ) {
    if (type === 'renewal') {
      return `Lease renewal for ${vars.propertyUnit}`;
    }
    if (type === 'welcome') {
      return `Welcome to ${vars.propertyUnit}`;
    }
    return `Rent balance for ${vars.propertyUnit}`;
  }

  private resolveMeta(
    type: SendTenantReminderInput['type'],
    vars: Record<string, string>,
  ) {
    if (type === 'renewal') {
      return [
        { label: 'Unit', value: vars.propertyUnit },
        { label: 'Renewal date', value: vars.endDate },
      ];
    }
    if (type === 'welcome') {
      return [
        { label: 'Unit', value: vars.propertyUnit },
        { label: 'Start date', value: vars.startDate },
        { label: 'Annual rent', value: `₦${vars.rentAmount}` },
        { label: 'Deposit', value: `₦${vars.depositAmount}` },
      ];
    }
    return [
      { label: 'Unit', value: vars.propertyUnit },
      { label: 'Balance due', value: `₦${vars.balanceDue}` },
    ];
  }

  private resolveTemplates(
    settings: Awaited<ReturnType<TenancySettingsService['getSettings']>>,
    type: SendTenantReminderInput['type'],
  ) {
    if (type === 'renewal') {
      return {
        emailSubject:
          settings.emailRenewalSubject ??
          'Lease renewal reminder — {{propertyUnit}}',
        emailBody:
          settings.emailRenewalBody ??
          'Dear {{tenantName}},\n\nYour lease for {{propertyUnit}} is due for renewal on {{endDate}}.\nPlease contact us to discuss renewal terms.\n\nWe look forward to continuing your tenancy.',
        smsBody:
          settings.smsRenewalTemplate ??
          'Hi {{tenantName}}, your lease for {{propertyUnit}} renews on {{endDate}}. Contact us to renew.',
      };
    }

    if (type === 'welcome') {
      return {
        emailSubject:
          settings.emailWelcomeSubject ?? 'Welcome — {{propertyUnit}} tenancy',
        emailBody:
          settings.emailWelcomeBody ??
          'Dear {{tenantName}},\n\nWelcome to {{propertyUnit}}. Your tenancy starts on {{startDate}}.\n\nAnnual rent: ₦{{rentAmount}}\nSecurity deposit: ₦{{depositAmount}}\n\nIf you have any questions, reply to this email and we will be glad to help.',
        smsBody:
          settings.smsWelcomeTemplate ??
          'Welcome {{tenantName}} to {{propertyUnit}}. Tenancy starts {{startDate}}.',
      };
    }

    return {
      emailSubject:
        settings.emailRentDueSubject ??
        'Rent balance reminder — {{propertyUnit}}',
      emailBody:
        settings.emailRentDueBody ??
        'Dear {{tenantName}},\n\nThis is a reminder that ₦{{balanceDue}} remains outstanding on your annual rent for {{propertyUnit}}.\n\nPlease arrange payment at your earliest convenience. If you have already paid, kindly disregard this notice.',
      smsBody:
        settings.smsRentDueTemplate ??
        'Hi {{tenantName}}, rent balance of ₦{{balanceDue}} is due for {{propertyUnit}}. Please pay promptly.',
    };
  }
}
