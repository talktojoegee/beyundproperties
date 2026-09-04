export const ADDON_TRIAL_DAYS = 14;

export const ADDON_BILLING_INTERVAL = {
  MONTH: 'month',
  YEAR: 'year',
} as const;

export type AddonBillingInterval =
  (typeof ADDON_BILLING_INTERVAL)[keyof typeof ADDON_BILLING_INTERVAL];

export const ADDON_ANNUAL_DISCOUNT_TYPE = {
  RATE: 'rate',
  FIXED: 'fixed',
} as const;

export type AddonAnnualDiscountType =
  (typeof ADDON_ANNUAL_DISCOUNT_TYPE)[keyof typeof ADDON_ANNUAL_DISCOUNT_TYPE];

export interface AddonBillingConfig {
  interval: AddonBillingInterval;
  trialDays: number;
  annualDiscountType: AddonAnnualDiscountType;
  annualDiscount: number;
}

export function parseAddonBillingConfig(
  metadata?: Record<string, unknown> | null,
): AddonBillingConfig {
  const billing =
    metadata && typeof metadata['billing'] === 'object' && metadata['billing']
      ? (metadata['billing'] as Record<string, unknown>)
      : {};

  const interval =
    billing['interval'] === ADDON_BILLING_INTERVAL.YEAR
      ? ADDON_BILLING_INTERVAL.YEAR
      : ADDON_BILLING_INTERVAL.MONTH;
  const trialDaysRaw = Number(billing['trialDays']);
  const annualDiscountType =
    billing['annualDiscountType'] === ADDON_ANNUAL_DISCOUNT_TYPE.FIXED
      ? ADDON_ANNUAL_DISCOUNT_TYPE.FIXED
      : ADDON_ANNUAL_DISCOUNT_TYPE.RATE;
  const annualDiscount = Number(billing['annualDiscount']);

  return {
    interval,
    trialDays:
      Number.isFinite(trialDaysRaw) && trialDaysRaw >= 0
        ? Math.round(trialDaysRaw)
        : ADDON_TRIAL_DAYS,
    annualDiscountType,
    annualDiscount: Number.isFinite(annualDiscount)
      ? Math.max(0, annualDiscount)
      : 0,
  };
}

/** Paid addons with trialDays > 0 offer a free trial; trialDays 0 means pay-first. */
export function addonOffersTrial(
  price: number | string | null | undefined,
  trialDays?: number | null,
): boolean {
  return Number(price ?? 0) > 0 && Number(trialDays ?? 0) > 0;
}

export const ADDON_BILLING_TERMS = [1, 3, 6, 12] as const;

export type AddonBillingTermMonths = (typeof ADDON_BILLING_TERMS)[number];

export function isAddonBillingTermMonths(
  value: unknown,
): value is AddonBillingTermMonths {
  return ADDON_BILLING_TERMS.includes(Number(value) as AddonBillingTermMonths);
}

export function parseAddonBillingTermMonths(
  value: unknown,
  fallback: AddonBillingTermMonths = 1,
): AddonBillingTermMonths {
  return isAddonBillingTermMonths(value)
    ? (Number(value) as AddonBillingTermMonths)
    : fallback;
}

export function getAddonBillingTermLabel(
  months: AddonBillingTermMonths,
): string {
  switch (months) {
    case 1:
      return '1 month';
    case 3:
      return '3 months';
    case 6:
      return '6 months';
    case 12:
      return '1 year';
  }
}

export function getAddonCheckoutAmount(
  monthlyPrice: number,
  billing: AddonBillingConfig,
  termMonths: number = billing.interval === ADDON_BILLING_INTERVAL.YEAR
    ? 12
    : 1,
): number {
  if (monthlyPrice <= 0) {
    return 0;
  }

  const months = parseAddonBillingTermMonths(termMonths);
  const base = monthlyPrice * months;
  if (months !== 12) {
    return Math.max(0, Math.round(base * 100) / 100);
  }

  const discounted =
    billing.annualDiscountType === ADDON_ANNUAL_DISCOUNT_TYPE.RATE
      ? base * (1 - billing.annualDiscount / 100)
      : base - billing.annualDiscount;
  return Math.max(0, Math.round(discounted * 100) / 100);
}

export function addAddonBillingMonths(from: Date, months: number): Date {
  const end = new Date(from.getTime());
  const day = end.getDate();
  end.setMonth(end.getMonth() + months);
  if (end.getDate() < day) {
    end.setDate(0);
  }
  return end;
}

export function getAddonPeriodStart(
  currentPeriodEnd?: Date | string | null,
  now = new Date(),
): Date {
  if (!currentPeriodEnd) {
    return now;
  }
  const parsed =
    currentPeriodEnd instanceof Date
      ? currentPeriodEnd
      : new Date(currentPeriodEnd);
  if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= now.getTime()) {
    return now;
  }
  return parsed;
}

export function addAddonBillingPeriod(
  from: Date,
  interval: AddonBillingInterval,
): Date {
  return addAddonBillingMonths(
    from,
    interval === ADDON_BILLING_INTERVAL.YEAR ? 12 : 1,
  );
}

export function getAddonPriceSuffix(interval?: string | null): string {
  return interval === ADDON_BILLING_INTERVAL.YEAR ? '/yr' : '/mo';
}

export function getAddonCatalogBilling(
  item?: {
    billingInterval?: string | null;
    trialDays?: number | null;
    annualDiscountType?: string | null;
    annualDiscount?: number | null;
  } | null,
): AddonBillingConfig {
  return parseAddonBillingConfig({
    billing: {
      interval: item?.billingInterval,
      trialDays: item?.trialDays,
      annualDiscountType: item?.annualDiscountType,
      annualDiscount: item?.annualDiscount,
    },
  });
}

export const ADDON_SLUGS = {
  PROPERTIES: 'properties',
  HR: 'hr',
  PAYROLL: 'payroll',
  LEAVE: 'leave',
  CRM: 'crm',
  INSPECTION: 'inspection',
  AGENTS: 'agents',
  TENANCY: 'tenancy',
  OWNERSHIP: 'ownership',
  RENT_COLLECTION: 'rent-collection',
  VISITORS: 'visitors',
  MESSAGING: 'messaging',
  BULK_SMS: 'bulk-sms',
  CALENDAR: 'calendar',
  TASKS: 'tasks',
  PROJECTS: 'projects',
  CHAT: 'chat',
  REPORTS: 'reports',
  AI_ASSISTANT: 'ai-assistant',
  ACCOUNTING: 'accounting',
  MEDIA: 'media',
  WORKFLOW: 'workflow',
  LOGISTICS: 'logistics',
  CONTENT_CREATOR: 'content-creator',
} as const;

export type AddonSlug = (typeof ADDON_SLUGS)[keyof typeof ADDON_SLUGS];

/** Free addons auto-installed for every tenant (sidebar + API access). */
export const CORE_ADDON_SLUGS: AddonSlug[] = [ADDON_SLUGS.HR];

/**
 * HR-dependent add-ons that appear only under HR navigation (not as top-level
 * Extensions items). Catalog fallback nav is suppressed for these slugs.
 */
export const HR_NESTED_ADDON_SLUGS: AddonSlug[] = [ADDON_SLUGS.LEAVE];

/**
 * Property portfolio add-ons that appear only under Properties navigation
 * (not as top-level Extensions items).
 */
export const PROPERTIES_NESTED_ADDON_SLUGS: AddonSlug[] = [
  ADDON_SLUGS.AGENTS,
  ADDON_SLUGS.INSPECTION,
  ADDON_SLUGS.TENANCY,
  ADDON_SLUGS.OWNERSHIP,
];

/**
 * Project add-ons that appear only under Projects navigation
 * (not as top-level Extensions items).
 */
export const PROJECTS_NESTED_ADDON_SLUGS: AddonSlug[] = [ADDON_SLUGS.TASKS];

/**
 * Installed add-ons that should not appear in the sidebar at all.
 */
export const SUPPRESSED_ADDON_NAV_SLUGS: AddonSlug[] = [ADDON_SLUGS.VISITORS];

/** Where nested premium addons appear in the sidebar (marketplace + docs). */
export const ADDON_NAV_PARENT_LABELS: Partial<Record<AddonSlug, string>> = {
  [ADDON_SLUGS.LEAVE]: 'HR → Leave management',
  [ADDON_SLUGS.AGENTS]: 'Properties → Agents',
  [ADDON_SLUGS.INSPECTION]: 'Properties → Inspections',
  [ADDON_SLUGS.TENANCY]: 'Properties → Tenancy',
  [ADDON_SLUGS.OWNERSHIP]: 'Properties → Ownership',
  [ADDON_SLUGS.TASKS]: 'Projects → Tasks',
};

export function getAddonNavPlacementLabel(slug: string): string | null {
  return ADDON_NAV_PARENT_LABELS[slug as AddonSlug] ?? null;
}

export function isNestedPremiumAddonSlug(slug: string): boolean {
  return (
    HR_NESTED_ADDON_SLUGS.includes(slug as AddonSlug) ||
    PROPERTIES_NESTED_ADDON_SLUGS.includes(slug as AddonSlug) ||
    PROJECTS_NESTED_ADDON_SLUGS.includes(slug as AddonSlug)
  );
}

/**
 * Add-ons that appear under the Portfolio sidebar section (not Extensions).
 */
export const PORTFOLIO_ADDON_SLUGS: AddonSlug[] = [ADDON_SLUGS.PROPERTIES];

export const WRITABLE_ADDON_STATUSES = new Set(['trial', 'active', 'grace']);

export const READABLE_ADDON_STATUSES = new Set([
  'trial',
  'active',
  'grace',
  'readonly',
]);

export const EXPIRED_ADDON_STATUSES = new Set(['cancelled', 'suspended']);

export interface AddonEntitlementDates {
  status: string;
  trialEndsAt?: Date | string | null;
  graceEndsAt?: Date | string | null;
  currentPeriodEnd?: Date | string | null;
}

function toDate(value?: Date | string | null): Date | null {
  if (!value) {
    return null;
  }
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Date-based addon access. Workspace/user login is not gated on this. */
export function resolveEffectiveAddonStatus(
  entitlement: AddonEntitlementDates,
  now = new Date(),
): string {
  const trialEndsAt = toDate(entitlement.trialEndsAt);
  const graceEndsAt = toDate(entitlement.graceEndsAt);
  const currentPeriodEnd = toDate(entitlement.currentPeriodEnd);

  if (
    entitlement.status === 'trial' &&
    trialEndsAt &&
    trialEndsAt.getTime() < now.getTime()
  ) {
    return 'cancelled';
  }

  if (
    (entitlement.status === 'grace' || entitlement.status === 'readonly') &&
    graceEndsAt &&
    graceEndsAt.getTime() < now.getTime()
  ) {
    return 'cancelled';
  }

  if (
    (entitlement.status === 'active' ||
      entitlement.status === 'grace' ||
      entitlement.status === 'readonly') &&
    currentPeriodEnd &&
    currentPeriodEnd.getTime() < now.getTime()
  ) {
    return 'cancelled';
  }

  return entitlement.status;
}

export function isReadableAddonEntitlement(
  entitlement: AddonEntitlementDates,
  now = new Date(),
): boolean {
  return READABLE_ADDON_STATUSES.has(
    resolveEffectiveAddonStatus(entitlement, now),
  );
}

export function isWritableAddonEntitlement(
  entitlement: AddonEntitlementDates,
  now = new Date(),
): boolean {
  return WRITABLE_ADDON_STATUSES.has(
    resolveEffectiveAddonStatus(entitlement, now),
  );
}

export function isExpiredAddonEntitlement(
  entitlement: AddonEntitlementDates,
  now = new Date(),
): boolean {
  return EXPIRED_ADDON_STATUSES.has(
    resolveEffectiveAddonStatus(entitlement, now),
  );
}

/** Trial end, grace end, or paid period end — whichever currently applies. */
export function getAddonAccessEndAt(
  entitlement: AddonEntitlementDates,
  now = new Date(),
): Date | null {
  const trialEndsAt = toDate(entitlement.trialEndsAt);
  const graceEndsAt = toDate(entitlement.graceEndsAt);
  const currentPeriodEnd = toDate(entitlement.currentPeriodEnd);
  const status = resolveEffectiveAddonStatus(entitlement, now);

  if (status === 'trial') {
    return trialEndsAt;
  }

  if (status === 'grace' || status === 'readonly') {
    return graceEndsAt ?? currentPeriodEnd;
  }

  if (status === 'active') {
    return currentPeriodEnd ?? trialEndsAt;
  }

  return currentPeriodEnd ?? graceEndsAt ?? trialEndsAt;
}
