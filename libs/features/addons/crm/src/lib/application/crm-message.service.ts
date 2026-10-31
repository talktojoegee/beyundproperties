import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BulkSmsService } from '@saas/addon-bulk-sms';
import {
  buildTenancyReminderEmailHtml,
  buildTenancyReminderEmailText,
  EmailService,
} from '@saas/auth';
import { ADDON_SLUGS } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { AddonEntitlementService } from '@saas/marketplace';
import { SendCrmMessageInput } from '@saas/validation';
import { CrmActivityService } from './crm-activity.service';

@Injectable()
export class CrmMessageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly bulkSms: BulkSmsService,
    private readonly entitlements: AddonEntitlementService,
    private readonly activities: CrmActivityService,
    private readonly configService: ConfigService,
  ) {}

  async send(
    tenantId: string,
    input: SendCrmMessageInput,
    createdByMembershipId?: string,
  ) {
    if (!input.leadId && !input.contactId) {
      throw new BadRequestException(
        'Message must be linked to a lead or contact',
      );
    }

    const lead = input.leadId
      ? await this.prisma.crmLead.findFirst({
          where: { id: input.leadId, tenantId, deletedAt: null },
          include: {
            contact: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
              },
            },
          },
        })
      : null;

    if (input.leadId && !lead) {
      throw new BadRequestException('Lead not found');
    }

    const contact = input.contactId
      ? await this.prisma.crmContact.findFirst({
          where: { id: input.contactId, tenantId, deletedAt: null },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        })
      : (lead?.contact ?? null);

    if (input.contactId && !contact) {
      throw new BadRequestException('Contact not found');
    }

    const recipientName =
      this.formatName(lead?.firstName, lead?.lastName) ||
      this.formatName(contact?.firstName, contact?.lastName) ||
      lead?.title ||
      'there';
    const email = (lead?.email || contact?.email || '').trim();
    const phone = (lead?.phone || contact?.phone || '').trim();
    const body = input.body.trim();
    const contactId = contact?.id ?? input.contactId ?? lead?.contactId ?? null;
    const leadId = lead?.id ?? input.leadId ?? null;

    if (input.channel === 'email') {
      if (!email) {
        throw new BadRequestException(
          'This contact has no email address on file.',
        );
      }

      const subject = input.subject?.trim();
      if (!subject) {
        throw new BadRequestException('Subject is required for email');
      }

      const workspace = await this.prisma.tenant.findFirst({
        where: { id: tenantId, deletedAt: null },
        select: { name: true },
      });
      const workspaceName = workspace?.name?.trim() || 'Workspace';
      const appName =
        this.configService.get<string>('MAILTRAP_FROM_NAME')?.trim() ||
        this.configService.get<string>('RESEND_FROM_NAME')?.trim() ||
        'Workspace Engine';

      await this.emailService.send({
        to: email,
        subject,
        html: buildTenancyReminderEmailHtml({
          workspaceName,
          appName,
          recipientName,
          subjectLabel: 'Message',
          headline: subject,
          bodyText: body,
        }),
        text: buildTenancyReminderEmailText({
          workspaceName,
          appName,
          recipientName,
          subjectLabel: 'Message',
          headline: subject,
          bodyText: body,
        }),
      });

      return this.activities.create(
        tenantId,
        {
          leadId: leadId ?? undefined,
          contactId: contactId ?? undefined,
          type: 'email',
          subject,
          body,
        },
        createdByMembershipId,
      );
    }

    await this.assertCanSendSms(tenantId);
    if (!phone) {
      throw new BadRequestException(
        'This contact has no phone number on file.',
      );
    }

    await this.bulkSms.sendSingleSms(tenantId, phone, body, input.senderId);

    const subject =
      input.subject?.trim() ||
      (body.length > 80 ? `${body.slice(0, 77)}…` : body);

    return this.activities.create(
      tenantId,
      {
        leadId: leadId ?? undefined,
        contactId: contactId ?? undefined,
        type: 'sms',
        subject,
        body,
      },
      createdByMembershipId,
    );
  }

  private async assertCanSendSms(tenantId: string) {
    const hasBulkSms = await this.entitlements.hasReadableAddon(
      tenantId,
      ADDON_SLUGS.BULK_SMS,
    );
    if (!hasBulkSms) {
      throw new BadRequestException(
        'Bulk SMS addon is required to send SMS. Install the free Bulk SMS addon from the marketplace, then top up your SMS wallet.',
      );
    }
  }

  private formatName(firstName?: string | null, lastName?: string | null) {
    return [firstName, lastName].filter(Boolean).join(' ').trim();
  }
}
