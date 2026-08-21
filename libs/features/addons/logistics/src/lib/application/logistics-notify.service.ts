import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EmailService } from '@saas/auth';
import { BulkSmsService } from '@saas/addon-bulk-sms';
import { ADDON_SLUGS, getLogisticsStatusLabel } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { AddonEntitlementService } from '@saas/marketplace';
import type { NotifyLogisticsShipmentInput } from '@saas/validation';
import {
  buildLogisticsNotifyEmailHtml,
  buildLogisticsNotifyEmailText,
} from './logistics-notify-email.template';

@Injectable()
export class LogisticsNotifyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly bulkSms: BulkSmsService,
    private readonly entitlements: AddonEntitlementService,
  ) {}

  private async tenantName(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { name: true },
    });
    return tenant?.name?.trim() || 'Logistics';
  }

  private trackUrl(trackingNumber: string) {
    const base =
      process.env['WEB_APP_URL']?.replace(/\/$/, '') ||
      process.env['NEXT_PUBLIC_APP_URL']?.replace(/\/$/, '') ||
      '';
    if (!base) return `/track/${trackingNumber}`;
    return `${base}/track/${trackingNumber}`;
  }

  async notifyShipment(
    tenantId: string,
    shipmentId: string,
    input: NotifyLogisticsShipmentInput,
  ) {
    const shipment = await this.prisma.logisticsShipment.findFirst({
      where: { id: shipmentId, tenantId },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    const tracking = shipment.trackingNumber;
    const statusLabel = getLogisticsStatusLabel(shipment.status);
    const trackUrl = this.trackUrl(tracking);
    const defaultMessage =
      input.message?.trim() ||
      `Update on shipment ${tracking}: status is now ${statusLabel}. Track your parcel here: ${trackUrl}`;
    const subject =
      input.subject?.trim() || `Shipment ${tracking} — ${statusLabel}`;
    const orgName = await this.tenantName(tenantId);

    const targets: Array<{
      label: string;
      name: string;
      email: string | null;
      phone: string;
    }> = [];
    if (input.audience === 'sender' || input.audience === 'both') {
      targets.push({
        label: 'sender',
        name: shipment.senderName,
        email: shipment.senderEmail,
        phone: shipment.senderPhone,
      });
    }
    if (input.audience === 'recipient' || input.audience === 'both') {
      targets.push({
        label: 'recipient',
        name: shipment.recipientName,
        email: shipment.recipientEmail,
        phone: shipment.recipientPhone,
      });
    }

    if (
      (input.channel === 'sms' || input.channel === 'both') &&
      !(await this.entitlements.hasReadableAddon(
        tenantId,
        ADDON_SLUGS.BULK_SMS,
      ))
    ) {
      throw new BadRequestException(
        'Bulk SMS addon is required to send SMS notifications. Install it from the marketplace and top up your wallet.',
      );
    }

    if (
      (input.channel === 'sms' || input.channel === 'both') &&
      !input.senderId?.trim()
    ) {
      throw new BadRequestException(
        'Select an approved Bulk SMS sender ID before sending SMS.',
      );
    }

    const results: Array<{
      audience: string;
      emailSent: boolean;
      smsSent: boolean;
      skippedReason?: string;
    }> = [];

    for (const target of targets) {
      let emailSent = false;
      let smsSent = false;
      let skippedReason: string | undefined;

      if (input.channel === 'email' || input.channel === 'both') {
        if (!target.email?.trim()) {
          skippedReason = `No email for ${target.label}`;
        } else {
          const emailParams = {
            recipientName: target.name,
            tenantName: orgName,
            subject,
            message: defaultMessage,
            trackingNumber: tracking,
            statusLabel,
            trackUrl,
            roleLabel: target.label,
          };
          await this.emailService.send({
            to: target.email.trim(),
            subject,
            text: buildLogisticsNotifyEmailText(emailParams),
            html: buildLogisticsNotifyEmailHtml(emailParams),
          });
          emailSent = true;
        }
      }

      if (input.channel === 'sms' || input.channel === 'both') {
        if (!target.phone?.trim()) {
          skippedReason = skippedReason
            ? `${skippedReason}; no phone`
            : `No phone for ${target.label}`;
        } else {
          // SMS: plain text only (no HTML)
          const smsBody = [
            defaultMessage,
            `Tracking: ${tracking}`,
            `Status: ${statusLabel}`,
          ]
            .join('\n')
            .slice(0, 320);
          await this.bulkSms.sendSingleSms(
            tenantId,
            target.phone.trim(),
            smsBody,
            input.senderId,
          );
          smsSent = true;
        }
      }

      results.push({
        audience: target.label,
        emailSent,
        smsSent,
        skippedReason,
      });
    }

    if (results.every((row) => !row.emailSent && !row.smsSent)) {
      throw new BadRequestException(
        results
          .map((r) => r.skippedReason)
          .filter(Boolean)
          .join('. ') || 'No notifications could be sent',
      );
    }

    return { trackingNumber: tracking, results };
  }

  async notifyContact(
    tenantId: string,
    contactId: string,
    input: {
      channel: 'email' | 'sms' | 'both';
      message: string;
      subject?: string;
      senderId?: string;
    },
  ) {
    const contact = await this.prisma.logisticsContact.findFirst({
      where: { id: contactId, tenantId, deletedAt: null },
    });
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    if (
      (input.channel === 'sms' || input.channel === 'both') &&
      !(await this.entitlements.hasReadableAddon(
        tenantId,
        ADDON_SLUGS.BULK_SMS,
      ))
    ) {
      throw new BadRequestException(
        'Bulk SMS addon is required to send SMS. Install it from the marketplace and top up your wallet.',
      );
    }

    if (
      (input.channel === 'sms' || input.channel === 'both') &&
      !input.senderId?.trim()
    ) {
      throw new BadRequestException(
        'Select an approved Bulk SMS sender ID before sending SMS.',
      );
    }

    const message = input.message.trim();
    const subject =
      input.subject?.trim() || `Message from logistics — ${contact.name}`;
    const orgName = await this.tenantName(tenantId);
    let emailSent = false;
    let smsSent = false;
    const skipped: string[] = [];

    if (input.channel === 'email' || input.channel === 'both') {
      if (!contact.email?.trim()) {
        skipped.push('No email on file');
      } else {
        const emailParams = {
          recipientName: contact.name,
          tenantName: orgName,
          subject,
          message,
        };
        await this.emailService.send({
          to: contact.email.trim(),
          subject,
          text: buildLogisticsNotifyEmailText(emailParams),
          html: buildLogisticsNotifyEmailHtml(emailParams),
        });
        emailSent = true;
      }
    }

    if (input.channel === 'sms' || input.channel === 'both') {
      if (!contact.phone?.trim()) {
        skipped.push('No phone on file');
      } else {
        // SMS: plain text only (no HTML)
        await this.bulkSms.sendSingleSms(
          tenantId,
          contact.phone.trim(),
          message.slice(0, 320),
          input.senderId,
        );
        smsSent = true;
      }
    }

    if (!emailSent && !smsSent) {
      throw new BadRequestException(
        skipped.join('. ') || 'No notifications could be sent',
      );
    }

    return {
      contactId: contact.id,
      emailSent,
      smsSent,
      skippedReason: skipped.length ? skipped.join('. ') : undefined,
    };
  }
}
