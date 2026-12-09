import { z } from 'zod';
import { ADDON_TRIAL_DAYS } from '@saas/constants';

export const installAddonSchema = z.object({
  config: z.record(z.string(), z.unknown()).optional(),
});

export const updateTenantAddonSchema = z.object({
  config: z.record(z.string(), z.unknown()).optional(),
});

export const updateAddonPricingSchema = z.object({
  price: z.coerce.number().min(0),
  interval: z.enum(['month', 'year']).default('month'),
  trialDays: z.coerce.number().int().min(0).max(365).default(ADDON_TRIAL_DAYS),
  annualDiscountType: z.enum(['rate', 'fixed']).default('rate'),
  annualDiscount: z.coerce.number().min(0).default(0),
});

export const updateAddonDependenciesSchema = z.object({
  dependsOn: z
    .array(z.string().trim().min(1).max(63))
    .max(50)
    .transform((slugs) => [...new Set(slugs)]),
});

export const updateAddonDetailsSchema = z
  .object({
    visibility: z.enum(['public', 'beta', 'private']).optional(),
    name: z.string().trim().min(1).max(150).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
  })
  .refine(
    (value) =>
      value.visibility !== undefined ||
      value.name !== undefined ||
      value.description !== undefined,
    { message: 'At least one field is required' },
  );

export type InstallAddonInput = z.infer<typeof installAddonSchema>;
export type UpdateTenantAddonInput = z.infer<typeof updateTenantAddonSchema>;
export type UpdateAddonPricingInput = z.infer<typeof updateAddonPricingSchema>;
export type UpdateAddonDependenciesInput = z.infer<
  typeof updateAddonDependenciesSchema
>;
export type UpdateAddonDetailsInput = z.infer<typeof updateAddonDetailsSchema>;

const emptyToUndefined = (value: unknown) =>
  value === '' || value === 'all' || value === undefined || value === null
    ? undefined
    : value;

export const platformAddonVisibilityEnum = z.enum([
  'public',
  'beta',
  'private',
]);

export const platformAddonOfferEnum = z.enum(['paid', 'core', 'free']);

export const platformAddonAdoptionEnum = z.enum([
  'live',
  'trial',
  'dormant',
  'none',
]);

export const platformAddonCatalogSortEnum = z.enum([
  'adoption',
  'mrr',
  'price',
  'name',
  'gap',
]);

export const listPlatformAddonCatalogSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(255).optional(),
  visibility: z.preprocess(
    emptyToUndefined,
    platformAddonVisibilityEnum.optional(),
  ),
  offer: z.preprocess(emptyToUndefined, platformAddonOfferEnum.optional()),
  adoption: z.preprocess(
    emptyToUndefined,
    platformAddonAdoptionEnum.optional(),
  ),
  sort: z.preprocess(emptyToUndefined, platformAddonCatalogSortEnum.optional()),
});

export type ListPlatformAddonCatalogQuery = z.infer<
  typeof listPlatformAddonCatalogSchema
>;
