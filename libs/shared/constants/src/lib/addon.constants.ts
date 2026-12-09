export const ADDON_TRIAL_DAYS = 7;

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
  /** Portfolio management (buildings, units, manage properties). */
  PROPERTIES: 'properties',
  /** Public/private listing channels and publishing. */
  PROPERTY_LISTINGS: 'property-listings',
  /** Estates / communities / mixed-use developments. */
  ESTATES: 'estates',
  /** Ownership records, allocations, and transfers. */
  OWNERSHIP: 'ownership',
  /** Tenants, leases, occupancy, and rent workflows. */
  TENANCY: 'tenancy',
  /** Property-scoped reports under the Properties section. */
  PROPERTY_REPORTS: 'property-reports',
  /** Field agents, assignments, and commissions. */
  AGENTS: 'agents',
  /** Always-on property lookups, statuses, and settings. */
  PROPERTY_SETTINGS: 'property-settings',
  HR: 'hr',
  PAYROLL: 'payroll',
  LEAVE: 'leave',
  CRM: 'crm',
  BULK_SMS: 'bulk-sms',
  CALENDAR: 'calendar',
  TASKS: 'tasks',
  PROJECTS: 'projects',
  CHAT: 'chat',
  REPORTS: 'reports',
  AI_ASSISTANT: 'ai-assistant',
  ACCOUNTING: 'accounting',
  MEDIA: 'media',
} as const;

export type AddonSlug = (typeof ADDON_SLUGS)[keyof typeof ADDON_SLUGS];

/**
 * Core addons are auto-installed and always active. They cannot be deactivated
 * or uninstalled. Everything else is free (price 0) or premium (price > 0).
 */
export const CORE_ADDON_SLUGS: AddonSlug[] = [
  ADDON_SLUGS.HR,
  ADDON_SLUGS.PROPERTY_SETTINGS,
];

export function isCoreAddonSlug(slug: string): slug is AddonSlug {
  return CORE_ADDON_SLUGS.includes(slug as AddonSlug);
}

/**
 * Modules that appear only under HR navigation (not as top-level items).
 */
export const HR_NESTED_ADDON_SLUGS: AddonSlug[] = [ADDON_SLUGS.LEAVE];

/**
 * Modules that appear only under the Properties sidebar section (not as
 * top-level nav / catalog fallback). Property Settings is the section shell
 * owner (core) and is intentionally excluded — same pattern as HR vs Leave.
 */
export const PROPERTIES_NESTED_ADDON_SLUGS: AddonSlug[] = [
  ADDON_SLUGS.PROPERTY_LISTINGS,
  ADDON_SLUGS.PROPERTIES,
  ADDON_SLUGS.ESTATES,
  ADDON_SLUGS.OWNERSHIP,
  ADDON_SLUGS.TENANCY,
  ADDON_SLUGS.PROPERTY_REPORTS,
  ADDON_SLUGS.AGENTS,
];

/**
 * Modules that appear only under Projects navigation.
 */
export const PROJECTS_NESTED_ADDON_SLUGS: AddonSlug[] = [ADDON_SLUGS.TASKS];

/**
 * Installed add-ons that should not appear in the sidebar at all.
 */
export const SUPPRESSED_ADDON_NAV_SLUGS: AddonSlug[] = [];

/** Where related modules appear in the sidebar. */
export const ADDON_NAV_PARENT_LABELS: Partial<Record<AddonSlug, string>> = {
  [ADDON_SLUGS.LEAVE]: 'HR → Leave management',
  [ADDON_SLUGS.PROPERTY_LISTINGS]: 'Properties → Property Listing',
  [ADDON_SLUGS.PROPERTIES]: 'Properties → Properties',
  [ADDON_SLUGS.ESTATES]: 'Properties → Estates / Communities',
  [ADDON_SLUGS.OWNERSHIP]: 'Properties → Ownership & Allocation',
  [ADDON_SLUGS.TENANCY]: 'Properties → Tenancy & Occupancy',
  [ADDON_SLUGS.PROPERTY_REPORTS]: 'Properties → Reports & Analytics',
  [ADDON_SLUGS.AGENTS]: 'Properties → Agents',
  [ADDON_SLUGS.PROPERTY_SETTINGS]: 'Properties → Property Settings',
  [ADDON_SLUGS.TASKS]: 'Projects → Tasks',
};

/** Sidebar section that hosts the property suite (driven by property-settings). */
export const PROPERTIES_SECTION_NAV_ID = 'properties' as const;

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

/** @deprecated All modules now appear as core sidebar sections. */
export const PORTFOLIO_ADDON_SLUGS: AddonSlug[] = [];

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

export type TenantAddonEntitlementRow = {
  addonSlug: string;
} & AddonEntitlementDates;

/** Matches marketplace registry entitlement resolution (core modules always on). */
export function buildActiveAddonSlugSet(
  installed: ReadonlyArray<TenantAddonEntitlementRow>,
  now = new Date(),
): Set<string> {
  const slugs = new Set<string>(CORE_ADDON_SLUGS);
  for (const row of installed) {
    if (isReadableAddonEntitlement(row, now)) {
      slugs.add(row.addonSlug);
    }
  }
  return slugs;
}

/** Sidebar item ids to expand after activation (nested property modules). */
export const ADDON_ACTIVATED_SIDEBAR_ITEM_IDS: Partial<
  Record<AddonSlug, string>
> = {
  [ADDON_SLUGS.PROPERTY_LISTINGS]: 'properties-listing',
  [ADDON_SLUGS.PROPERTIES]: 'properties-portfolio',
  [ADDON_SLUGS.ESTATES]: 'properties-estates',
  [ADDON_SLUGS.OWNERSHIP]: 'properties-ownership',
  [ADDON_SLUGS.TENANCY]: 'properties-tenancy',
  [ADDON_SLUGS.PROPERTY_REPORTS]: 'properties-reports',
  [ADDON_SLUGS.AGENTS]: 'properties-agents',
  [ADDON_SLUGS.LEAVE]: 'hr-leave',
  [ADDON_SLUGS.TASKS]: 'projects-tasks',
};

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
