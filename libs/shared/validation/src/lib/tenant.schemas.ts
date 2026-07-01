import { z } from 'zod';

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
