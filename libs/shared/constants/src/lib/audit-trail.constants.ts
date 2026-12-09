import { ADDON_SLUGS, type AddonSlug } from './addon.constants';

/** Internal audit data sources aggregated into the tenant audit trail. */
export const AUDIT_TRAIL_SOURCE_KEYS = [
  'property_ownership',
  'hr_employee',
  'ai_assistant',
  'accounting_journal',
  'bulk_sms',
] as const;

export type AuditTrailSourceKey = (typeof AUDIT_TRAIL_SOURCE_KEYS)[number];

export const AUDIT_TRAIL_SOURCE_LABELS: Record<AuditTrailSourceKey, string> = {
  property_ownership: 'Properties',
  hr_employee: 'HR',
  ai_assistant: 'AI Assistant',
  accounting_journal: 'Accounting',
  bulk_sms: 'Bulk SMS',
};

/**
 * Maps addon slugs to audit data sources.
 * Addons without an entry still appear in the filter when active; they return
 * no rows until a source is registered here.
 */
export const ADDON_SLUG_TO_AUDIT_SOURCES: Partial<
  Record<AddonSlug, readonly AuditTrailSourceKey[]>
> = {
  [ADDON_SLUGS.PROPERTIES]: ['property_ownership'],
  [ADDON_SLUGS.OWNERSHIP]: ['property_ownership'],
  [ADDON_SLUGS.AGENTS]: ['property_ownership'],
  [ADDON_SLUGS.TENANCY]: ['property_ownership'],
  [ADDON_SLUGS.HR]: ['hr_employee'],
  [ADDON_SLUGS.LEAVE]: ['hr_employee'],
  [ADDON_SLUGS.PAYROLL]: ['hr_employee'],
  [ADDON_SLUGS.AI_ASSISTANT]: ['ai_assistant'],
  [ADDON_SLUGS.ACCOUNTING]: ['accounting_journal'],
  [ADDON_SLUGS.BULK_SMS]: ['bulk_sms'],
};

export function getAuditSourcesForAddonSlug(
  slug: string,
): AuditTrailSourceKey[] {
  return [...(ADDON_SLUG_TO_AUDIT_SOURCES[slug as AddonSlug] ?? [])];
}

export function getDefaultAuditSourceLabel(
  source: AuditTrailSourceKey,
): string {
  return AUDIT_TRAIL_SOURCE_LABELS[source];
}

/** @deprecated Use addonSlug filter instead. Kept for legacy module query values. */
export const LEGACY_MODULE_TO_ADDON_SLUG: Record<string, AddonSlug> = {
  properties: ADDON_SLUGS.PROPERTIES,
  hr: ADDON_SLUGS.HR,
  ai_assistant: ADDON_SLUGS.AI_ASSISTANT,
  accounting: ADDON_SLUGS.ACCOUNTING,
};

export function resolveAuditTrailAddonSlugFilter(
  addonSlug?: string,
  legacyModule?: string,
): string | undefined {
  if (addonSlug?.trim()) {
    return addonSlug.trim();
  }
  if (legacyModule && legacyModule in LEGACY_MODULE_TO_ADDON_SLUG) {
    return LEGACY_MODULE_TO_ADDON_SLUG[legacyModule];
  }
  return undefined;
}
