import { PLATFORM_ENV_ALL_KEYS } from '@saas/constants';
import { z } from 'zod';

const envValueSchema = z
  .union([z.string(), z.number(), z.boolean()])
  .optional();

export const updatePlatformEnvSectionSchema = z.object({
  section: z.string().min(1),
  values: z.record(z.string(), envValueSchema),
});

export const updatePlatformEnvConfigSchema = z.object({
  sections: z.array(updatePlatformEnvSectionSchema).min(1),
});

export type UpdatePlatformEnvSectionInput = z.infer<
  typeof updatePlatformEnvSectionSchema
>;

export const platformEnvKeySchema = z.enum(
  PLATFORM_ENV_ALL_KEYS as [string, ...string[]],
);
