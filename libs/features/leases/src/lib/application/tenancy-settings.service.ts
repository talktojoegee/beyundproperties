import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { TenancySettingsSummary } from '@saas/domain-property';
import { UpdateTenancySettingsInput } from '@saas/validation';

const DEFAULT_TEMPLATES = {
  emailRenewalSubject: 'Lease renewal reminder — {{propertyUnit}}',
  emailRenewalBody:
    'Dear {{tenantName}},\n\nYour lease for {{propertyUnit}} is due for renewal on {{endDate}}.\nPlease contact us to discuss renewal terms.\n\nRegards,\nProperty Management',
  emailRentDueSubject: 'Rent balance reminder — {{propertyUnit}}',
  emailRentDueBody:
    'Dear {{tenantName}},\n\nThis is a reminder that ₦{{balanceDue}} remains outstanding on your annual rent for {{propertyUnit}}.\nPlease arrange payment at your earliest convenience.\n\nRegards,\nProperty Management',
  emailWelcomeSubject: 'Welcome — {{propertyUnit}} tenancy',
  emailWelcomeBody:
    'Dear {{tenantName}},\n\nWelcome to {{propertyUnit}}. Your tenancy starts on {{startDate}}.\nAnnual rent: ₦{{rentAmount}}. Security deposit: ₦{{depositAmount}}.\n\nRegards,\nProperty Management',
  smsRenewalTemplate:
    'Hi {{tenantName}}, your lease for {{propertyUnit}} renews on {{endDate}}. Contact us to renew.',
  smsRentDueTemplate:
    'Hi {{tenantName}}, rent balance of ₦{{balanceDue}} is due for {{propertyUnit}}. Please pay promptly.',
  smsWelcomeTemplate:
    'Welcome {{tenantName}} to {{propertyUnit}}. Tenancy starts {{startDate}}.',
};

@Injectable()
export class TenancySettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings(tenantId: string): Promise<TenancySettingsSummary> {
    const row = await this.ensureSettings(tenantId);
    return this.toSummary(row);
  }

  async updateSettings(
    tenantId: string,
    input: UpdateTenancySettingsInput,
  ): Promise<TenancySettingsSummary> {
    await this.ensureSettings(tenantId);

    const row = await this.prisma.tenancySettings.update({
      where: { tenantId },
      data: {
        renewalReminderDays: input.renewalReminderDays,
        rentDueReminderDays: input.rentDueReminderDays,
        noticePeriodDays: input.noticePeriodDays,
        defaultLeaseTermMonths: input.defaultLeaseTermMonths,
        postPaymentsToLedger: input.postPaymentsToLedger,
        emailRenewalSubject: input.emailRenewalSubject,
        emailRenewalBody: input.emailRenewalBody,
        emailRentDueSubject: input.emailRentDueSubject,
        emailRentDueBody: input.emailRentDueBody,
        emailWelcomeSubject: input.emailWelcomeSubject,
        emailWelcomeBody: input.emailWelcomeBody,
        smsRenewalTemplate: input.smsRenewalTemplate,
        smsRentDueTemplate: input.smsRentDueTemplate,
        smsWelcomeTemplate: input.smsWelcomeTemplate,
      },
    });

    return this.toSummary(row);
  }

  private async ensureSettings(tenantId: string) {
    const existing = await this.prisma.tenancySettings.findUnique({
      where: { tenantId },
    });
    if (existing) {
      return existing;
    }

    return this.prisma.tenancySettings.create({
      data: {
        tenantId,
        ...DEFAULT_TEMPLATES,
      },
    });
  }

  private toSummary(row: {
    id: string;
    renewalReminderDays: number;
    rentDueReminderDays: number;
    noticePeriodDays: number;
    defaultLeaseTermMonths: number;
    postPaymentsToLedger: boolean;
    emailRenewalSubject: string | null;
    emailRenewalBody: string | null;
    emailRentDueSubject: string | null;
    emailRentDueBody: string | null;
    emailWelcomeSubject: string | null;
    emailWelcomeBody: string | null;
    smsRenewalTemplate: string | null;
    smsRentDueTemplate: string | null;
    smsWelcomeTemplate: string | null;
  }): TenancySettingsSummary {
    return {
      id: row.id,
      renewalReminderDays: row.renewalReminderDays,
      rentDueReminderDays: row.rentDueReminderDays,
      noticePeriodDays: row.noticePeriodDays,
      defaultLeaseTermMonths: row.defaultLeaseTermMonths,
      postPaymentsToLedger: row.postPaymentsToLedger,
      emailRenewalSubject: row.emailRenewalSubject,
      emailRenewalBody: row.emailRenewalBody,
      emailRentDueSubject: row.emailRentDueSubject,
      emailRentDueBody: row.emailRentDueBody,
      emailWelcomeSubject: row.emailWelcomeSubject,
      emailWelcomeBody: row.emailWelcomeBody,
      smsRenewalTemplate: row.smsRenewalTemplate,
      smsRentDueTemplate: row.smsRentDueTemplate,
      smsWelcomeTemplate: row.smsWelcomeTemplate,
    };
  }
}
