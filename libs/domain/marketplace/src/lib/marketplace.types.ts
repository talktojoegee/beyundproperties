import { AddonEntitlementStatus } from '@saas/constants';

export interface AddonCatalogItem {
  id: string;
  slug: string;
  name: string;
  version: string;
  description: string | null;
  longDescription: string | null;
  businessBenefits: string[];
  price: string;
  visibility: string;
  isCore: boolean;
  dependencies: string[];
  relatedAddons: string[];
  billingInterval: 'month' | 'year';
  trialDays: number;
  annualDiscountType: 'rate' | 'fixed';
  annualDiscount: number;
}

export interface TenantAddonSummary {
  id: string;
  addonSlug: string;
  addonName: string;
  status: AddonEntitlementStatus;
  config: Record<string, unknown>;
  trialEndsAt: string | null;
  graceEndsAt: string | null;
  currentPeriodEnd?: string | null;
  installedAt: string;
  activatedAt: string | null;
}

export interface AddonRegistrySnapshot {
  navigation: Array<{
    id: string;
    label: string;
    href: string;
    icon?: string;
    permission?: string;
    addonSlug?: string;
    children?: AddonRegistrySnapshot['navigation'];
  }>;
  widgets: Array<{
    id: string;
    title: string;
    component: string;
    permission?: string;
    addonSlug?: string;
    defaultSize?: { w: number; h: number };
  }>;
}
