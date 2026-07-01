import { z } from 'zod';

export const installAddonSchema = z.object({
  config: z.record(z.string(), z.unknown()).optional(),
});

export const updateTenantAddonSchema = z.object({
  config: z.record(z.string(), z.unknown()).optional(),
});

export type InstallAddonInput = z.infer<typeof installAddonSchema>;
export type UpdateTenantAddonInput = z.infer<typeof updateTenantAddonSchema>;
