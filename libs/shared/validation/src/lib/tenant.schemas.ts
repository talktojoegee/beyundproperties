import { z } from 'zod';
import { paginationSchema } from './property.schemas';

const tenantAssetUrlSchema = z
  .string()
  .max(500)
  .refine(
    (value) =>
      value === '' || value.startsWith('/') || /^https?:\/\//i.test(value),
    'Must be a valid URL or upload path',
  );

export const tenantBrandingSchema = z.object({
  tagline: z.string().max(255).optional(),
  primaryColor: z.string().max(20).optional(),
  logoUrl: tenantAssetUrlSchema.optional().or(z.literal('')),
  faviconUrl: tenantAssetUrlSchema.optional().or(z.literal('')),
});

export const tenantProfileSchema = z.object({
  legalName: z.string().max(255).optional(),
  supportEmail: z.string().email().max(255).optional().or(z.literal('')),
  supportPhone: z.string().max(50).optional(),
  websiteUrl: z.string().url().max(500).optional().or(z.literal('')),
  address: z.string().max(500).optional(),
  timezone: z.string().max(100).optional(),
});

export const tenantSeoSchema = z.object({
  metaTitle: z.string().max(120).optional(),
  metaDescription: z.string().max(320).optional(),
  keywords: z.string().max(500).optional(),
  ogImageUrl: tenantAssetUrlSchema.optional().or(z.literal('')),
  allowIndexing: z.boolean().optional(),
});

export const tenantPaymentsSchema = z.object({
  enabled: z.boolean().optional(),
  paystackPublicKey: z.string().max(255).optional().or(z.literal('')),
  paystackSecretKey: z.string().max(255).optional().or(z.literal('')),
});

export const updateTenantSettingsSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  branding: tenantBrandingSchema.optional(),
  profile: tenantProfileSchema.optional(),
  seo: tenantSeoSchema.optional(),
  payments: tenantPaymentsSchema.optional(),
});

export type UpdateTenantSettingsInput = z.infer<
  typeof updateTenantSettingsSchema
>;

const emptyToUndefined = (value: unknown) =>
  value === '' || value === 'all' || value === undefined || value === null
    ? undefined
    : value;

export const platformTenantStatusEnum = z.enum([
  'active',
  'trial',
  'suspended',
  'cancelled',
]);

export const platformTenantSortEnum = z.enum([
  'createdAt:desc',
  'createdAt:asc',
  'name:asc',
  'name:desc',
  'addonCount:desc',
  'addonCount:asc',
  'userCount:desc',
  'userCount:asc',
  'mrr:desc',
  'mrr:asc',
]);

export const platformTenantPerformanceEnum = z.enum([
  'top-addons',
  'top-mrr',
  'most-users',
]);

export const listPlatformTenantsSchema = paginationSchema.extend({
  status: z.preprocess(emptyToUndefined, platformTenantStatusEnum.optional()),
  sort: z.preprocess(emptyToUndefined, platformTenantSortEnum.optional()),
  performance: z.preprocess(
    emptyToUndefined,
    platformTenantPerformanceEnum.optional(),
  ),
  minAddons: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(0).max(1000).optional(),
  ),
});

export type ListPlatformTenantsQuery = z.infer<typeof listPlatformTenantsSchema>;

export const updatePlatformTenantSchema = z
  .object({
    status: platformTenantStatusEnum.optional(),
    extendTrialDays: z.coerce.number().int().min(1).max(90).optional(),
  })
  .refine((value) => value.status !== undefined || value.extendTrialDays !== undefined, {
    message: 'Provide a status or trial extension',
  });

export type UpdatePlatformTenantInput = z.infer<typeof updatePlatformTenantSchema>;

export const platformTenantAddonStatusEnum = z.enum([
  'trial',
  'active',
  'expired',
  'cancelled',
]);

export const updatePlatformTenantAddonSchema = z
  .object({
    status: platformTenantAddonStatusEnum.optional(),
    extendDays: z.coerce.number().int().min(1).max(365).optional(),
    periodEndsAt: z.coerce.date().optional(),
    note: z.string().trim().max(500).optional(),
  })
  .refine(
    (value) =>
      value.status !== undefined ||
      value.extendDays !== undefined ||
      value.periodEndsAt !== undefined,
    { message: 'Provide a status, extension, or expiration date' },
  );

export type UpdatePlatformTenantAddonInput = z.infer<
  typeof updatePlatformTenantAddonSchema
>;
