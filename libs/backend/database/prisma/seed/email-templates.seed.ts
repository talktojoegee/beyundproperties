import { Prisma } from '../../src/generated/prisma/client';
import {
  AUTH_EMAIL_TRIGGER_KEYS,
  EMAIL_TRIGGER_KEYS,
  EmailTriggerKey,
  type AuthEmailTriggerKey,
} from '@saas/constants';
import {
  AUTH_EMAIL_VARIABLES,
  buildAuthLifecycleEmailHtml,
  buildAuthLifecycleEmailText,
  defaultAuthEmailPreheader,
  defaultAuthEmailSubject,
} from '@saas/auth';
import {
  buildAddonSubscriptionEmailHtml,
  buildAddonSubscriptionEmailText,
  defaultAddonEmailPreheader,
  defaultAddonEmailSubject,
} from '@saas/notifications';

const ADDON_TEMPLATE_SLUGS: Record<
  Exclude<EmailTriggerKey, AuthEmailTriggerKey>,
  string
> = {
  addon_subscribe: 'addon-subscribe-confirmation',
  addon_renew: 'addon-renew-confirmation',
  addon_extend: 'addon-extend-confirmation',
  addon_admin_extend: 'addon-admin-extend-confirmation',
};

const ADDON_TEMPLATE_NAMES: Record<
  Exclude<EmailTriggerKey, AuthEmailTriggerKey>,
  string
> = {
  addon_subscribe: 'Addon subscription confirmation',
  addon_renew: 'Addon renewal confirmation',
  addon_extend: 'Addon extension confirmation',
  addon_admin_extend: 'Addon admin extension notice',
};

const ADDON_AUTOMATION_NAMES: Record<
  Exclude<EmailTriggerKey, AuthEmailTriggerKey>,
  string
> = {
  addon_subscribe:
    'Send confirmation when a workspace subscribes to a paid addon',
  addon_renew:
    'Send confirmation when an expired addon subscription is renewed',
  addon_extend:
    'Send confirmation when an active addon subscription is extended',
  addon_admin_extend:
    'Notify workspace when platform admin extends addon access',
};

const AUTH_TEMPLATE_SLUGS: Record<AuthEmailTriggerKey, string> = {
  auth_verify_email: 'auth-verify-email',
  auth_welcome: 'auth-welcome',
};

const AUTH_TEMPLATE_NAMES: Record<AuthEmailTriggerKey, string> = {
  auth_verify_email: 'Verify email address',
  auth_welcome: 'Welcome new workspace',
};

const AUTH_AUTOMATION_NAMES: Record<AuthEmailTriggerKey, string> = {
  auth_verify_email: 'Send verification link after registration or resend',
  auth_welcome: 'Send welcome email when a new workspace is created',
};

const ADDON_VARIABLES = [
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
];

function isAuthTrigger(key: EmailTriggerKey): key is AuthEmailTriggerKey {
  return (AUTH_EMAIL_TRIGGER_KEYS as readonly string[]).includes(key);
}

export async function seedEmailTemplates(
  tx: Prisma.TransactionClient,
): Promise<void> {
  for (const triggerKey of EMAIL_TRIGGER_KEYS) {
    if (isAuthTrigger(triggerKey)) {
      const slug = AUTH_TEMPLATE_SLUGS[triggerKey];
      const template = await tx.emailTemplate.upsert({
        where: { slug },
        create: {
          slug,
          name: AUTH_TEMPLATE_NAMES[triggerKey],
          description: AUTH_AUTOMATION_NAMES[triggerKey],
          category:
            triggerKey === 'auth_welcome' ? 'lifecycle' : 'transactional',
          triggerKey,
          subject: defaultAuthEmailSubject(triggerKey),
          preheader: defaultAuthEmailPreheader(triggerKey),
          htmlBody: buildAuthLifecycleEmailHtml(triggerKey),
          textBody: buildAuthLifecycleEmailText(triggerKey),
          variables: [...AUTH_EMAIL_VARIABLES],
          isActive: true,
          isSystem: true,
        },
        update: {
          name: AUTH_TEMPLATE_NAMES[triggerKey],
          description: AUTH_AUTOMATION_NAMES[triggerKey],
          category:
            triggerKey === 'auth_welcome' ? 'lifecycle' : 'transactional',
          triggerKey,
          subject: defaultAuthEmailSubject(triggerKey),
          preheader: defaultAuthEmailPreheader(triggerKey),
          htmlBody: buildAuthLifecycleEmailHtml(triggerKey),
          textBody: buildAuthLifecycleEmailText(triggerKey),
          variables: [...AUTH_EMAIL_VARIABLES],
          isActive: true,
          isSystem: true,
        },
      });

      await tx.emailAutomation.upsert({
        where: { triggerKey },
        create: {
          name: AUTH_TEMPLATE_NAMES[triggerKey],
          description: AUTH_AUTOMATION_NAMES[triggerKey],
          triggerKey,
          templateId: template.id,
          isActive: true,
          delayMinutes: 0,
        },
        update: {
          name: AUTH_TEMPLATE_NAMES[triggerKey],
          description: AUTH_AUTOMATION_NAMES[triggerKey],
          templateId: template.id,
        },
      });
      continue;
    }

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
        variables: ADDON_VARIABLES,
        isActive: true,
        isSystem: true,
      },
      update: {
        name: ADDON_TEMPLATE_NAMES[triggerKey],
        description: ADDON_AUTOMATION_NAMES[triggerKey],
        category: 'transactional',
        triggerKey,
        subject: defaultAddonEmailSubject(triggerKey),
        preheader: defaultAddonEmailPreheader(triggerKey),
        htmlBody: buildAddonSubscriptionEmailHtml({ triggerKey }),
        textBody: buildAddonSubscriptionEmailText(triggerKey),
        variables: ADDON_VARIABLES,
        isActive: true,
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
