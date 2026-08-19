export const EMAIL_TEMPLATE_CATEGORIES = [
  'transactional',
  'marketing',
  'lifecycle',
] as const;

export type EmailTemplateCategory = (typeof EMAIL_TEMPLATE_CATEGORIES)[number];

export const EMAIL_TRIGGER_KEYS = [
  'addon_subscribe',
  'addon_renew',
  'addon_extend',
  'addon_admin_extend',
] as const;

export type EmailTriggerKey = (typeof EMAIL_TRIGGER_KEYS)[number];

export const EMAIL_TRIGGER_LABELS: Record<EmailTriggerKey, string> = {
  addon_subscribe: 'Addon subscription confirmed',
  addon_renew: 'Addon subscription renewed',
  addon_extend: 'Addon subscription extended',
  addon_admin_extend: 'Addon extended by platform admin',
};

export const EMAIL_MERGE_TAGS = [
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
] as const;

export type EmailMergeTag = (typeof EMAIL_MERGE_TAGS)[number];
