export const ADDON_TRIAL_DAYS = 14;

export const ADDON_SLUGS = {
  HR: 'hr',
  PAYROLL: 'payroll',
  LEAVE: 'leave',
  CRM: 'crm',
  INSPECTION: 'inspection',
  AGENTS: 'agents',
  RENT_COLLECTION: 'rent-collection',
  VISITORS: 'visitors',
  MESSAGING: 'messaging',
  CALENDAR: 'calendar',
  TASKS: 'tasks',
  CHAT: 'chat',
  REPORTS: 'reports',
  AI_ASSISTANT: 'ai-assistant',
  ACCOUNTING: 'accounting',
  MEDIA: 'media',
} as const;

export type AddonSlug = (typeof ADDON_SLUGS)[keyof typeof ADDON_SLUGS];

/** Free addons auto-installed for every tenant (sidebar + API access). */
export const CORE_ADDON_SLUGS: AddonSlug[] = [ADDON_SLUGS.HR];

/**
 * HR-dependent add-ons that appear only under HR navigation (not as top-level
 * Extensions items). Catalog fallback nav is suppressed for these slugs.
 */
export const HR_NESTED_ADDON_SLUGS: AddonSlug[] = [
  ADDON_SLUGS.LEAVE,
  ADDON_SLUGS.PAYROLL,
];

export const WRITABLE_ADDON_STATUSES = new Set(['trial', 'active', 'grace']);

export const READABLE_ADDON_STATUSES = new Set([
  'trial',
  'active',
  'grace',
  'readonly',
]);
