import { Prisma } from '../../src/generated/prisma/client';
import { EMAIL_TRIGGER_KEYS, EmailTriggerKey } from '@saas/constants';
import {
  buildAddonSubscriptionEmailHtml,
  buildAddonSubscriptionEmailText,
  defaultAddonEmailPreheader,
  defaultAddonEmailSubject,
} from '../../../notifications/src/lib/infrastructure/default-addon-email.template';

const ADDON_TEMPLATE_SLUGS: Record<EmailTriggerKey, string> = {
  addon_subscribe: 'addon-subscribe-confirmation',
  addon_renew: 'addon-renew-confirmation',
  addon_extend: 'addon-extend-confirmation',
  addon_admin_extend: 'addon-admin-extend-confirmation',
};

const ADDON_TEMPLATE_NAMES: Record<EmailTriggerKey, string> = {
  addon_subscribe: 'Addon subscription confirmation',
  addon_renew: 'Addon renewal confirmation',
  addon_extend: 'Addon extension confirmation',
  addon_admin_extend: 'Addon admin extension notice',
};

const ADDON_AUTOMATION_NAMES: Record<EmailTriggerKey, string> = {
  addon_subscribe: 'Send confirmation when a workspace subscribes to a paid addon',
  addon_renew: 'Send confirmation when an expired addon subscription is renewed',
  addon_extend: 'Send confirmation when an active addon subscription is extended',
  addon_admin_extend: 'Notify workspace when platform admin extends addon access',
};

export async function seedEmailTemplates(
  tx: Prisma.TransactionClient,
): Promise<void> {
  for (const triggerKey of EMAIL_TRIGGER_KEYS) {
    const slug = ADDON_TEMPLATE_SLUGS[triggerKey];
    const template = await tx.emailTemplate.upsert({
      where: { slug },
      create: {
        slug,
        name: ADDON_TEMPLATE_NAMES[triggerKey],
        description: ADDON_AUTOMATION_NAMES[triggerKey],
        category: 'transactional',
        triggerKey,
        subject: defaultAddonEmailSubject(triggerKey),
        preheader: defaultAddonEmailPreheader(triggerKey),
        htmlBody: buildAddonSubscriptionEmailHtml({ triggerKey }),
        textBody: buildAddonSubscriptionEmailText(triggerKey),
        variables: [
          'customerName',
          'customerEmail',
          'tenantName',
          'addonName',
          'addonSlug',
          'termMonths',
          'termLabel',
          'amountFormatted',
          'periodStart',
          'periodEnd',
          'actionLabel',
          'dashboardUrl',
          'marketplaceUrl',
          'appName',
          'supportEmail',
        ],
        isActive: true,
        isSystem: true,
      },
      update: {
        name: ADDON_TEMPLATE_NAMES[triggerKey],
        description: ADDON_AUTOMATION_NAMES[triggerKey],
        category: 'transactional',
        triggerKey,
        isSystem: true,
      },
    });

    await tx.emailAutomation.upsert({
      where: { triggerKey },
      create: {
        name: ADDON_TEMPLATE_NAMES[triggerKey],
        description: ADDON_AUTOMATION_NAMES[triggerKey],
        triggerKey,
        templateId: template.id,
        isActive: true,
        delayMinutes: 0,
      },
      update: {
        name: ADDON_TEMPLATE_NAMES[triggerKey],
        description: ADDON_AUTOMATION_NAMES[triggerKey],
        templateId: template.id,
      },
    });
  }
}
