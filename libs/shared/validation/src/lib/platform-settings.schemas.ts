import { z } from 'zod';
import { PLATFORM_CURRENCY_CODES } from '@saas/constants';

export const platformCurrencyEnum = z.enum(PLATFORM_CURRENCY_CODES);

const optionalContactText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => {
      if (value === undefined) return undefined;
      if (value === null || value === '') return null;
      return value;
    });

const optionalEmail = z
  .string()
  .trim()
  .max(160)
  .optional()
  .nullable()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    return value;
  })
  .refine(
    (value) =>
      value === undefined ||
      value === null ||
      z.string().email().safeParse(value).success,
    { message: 'Enter a valid email address' },
  );

const platformAssetUrlSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .nullable()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    return value;
  })
  .refine(
    (value) =>
      value === undefined ||
      value === null ||
      value.startsWith('/') ||
      /^https?:\/\//i.test(value),
    { message: 'Must be a valid URL or upload path' },
  );

export const updatePlatformSettingsSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    defaultCurrency: platformCurrencyEnum.optional(),
    defaultTimezone: z.string().trim().min(1).max(80).optional(),
    logoUrl: platformAssetUrlSchema,
    faviconUrl: platformAssetUrlSchema,
    ogImageUrl: platformAssetUrlSchema,
    metaTitle: optionalContactText(120),
    metaDescription: optionalContactText(320),
    keywords: optionalContactText(500),
    allowIndexing: z.boolean().optional(),
    contactPhone: optionalContactText(40),
    contactEmail: optionalEmail,
    contactAddress: optionalContactText(255),
    socialTwitter: optionalContactText(255),
    socialFacebook: optionalContactText(255),
    socialInstagram: optionalContactText(255),
    socialLinkedIn: optionalContactText(255),
    socialYoutube: optionalContactText(255),
    socialWhatsapp: optionalContactText(40),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.defaultCurrency !== undefined ||
      value.defaultTimezone !== undefined ||
      value.logoUrl !== undefined ||
      value.faviconUrl !== undefined ||
      value.ogImageUrl !== undefined ||
      value.metaTitle !== undefined ||
      value.metaDescription !== undefined ||
      value.keywords !== undefined ||
      value.allowIndexing !== undefined ||
      value.contactPhone !== undefined ||
      value.contactEmail !== undefined ||
      value.contactAddress !== undefined ||
      value.socialTwitter !== undefined ||
      value.socialFacebook !== undefined ||
      value.socialInstagram !== undefined ||
      value.socialLinkedIn !== undefined ||
      value.socialYoutube !== undefined ||
      value.socialWhatsapp !== undefined,
    { message: 'Provide at least one setting to update' },
  );

export type UpdatePlatformSettingsInput = z.infer<
  typeof updatePlatformSettingsSchema
>;
