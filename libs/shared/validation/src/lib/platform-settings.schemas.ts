import { z } from 'zod';
import { PLATFORM_CURRENCY_CODES } from '@saas/constants';

export const platformCurrencyEnum = z.enum(PLATFORM_CURRENCY_CODES);

export const updatePlatformSettingsSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    defaultCurrency: platformCurrencyEnum.optional(),
    defaultTimezone: z.string().trim().min(1).max(80).optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.defaultCurrency !== undefined ||
      value.defaultTimezone !== undefined,
    { message: 'Provide at least one setting to update' },
  );

export type UpdatePlatformSettingsInput = z.infer<
  typeof updatePlatformSettingsSchema
>;
