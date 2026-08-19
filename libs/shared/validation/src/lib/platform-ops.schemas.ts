import { z } from 'zod';

const emptyToUndefined = (value: unknown) =>
  value === '' || value === 'all' || value === undefined || value === null
    ? undefined
    : value;

export const platformLogLevelEnum = z.enum(['info', 'warn', 'error']);
export const platformLogWindowEnum = z.enum(['15m', '1h', '24h', '7d']);
export const platformLogMethodEnum = z.enum([
  'GET',
  'POST',
  'PATCH',
  'PUT',
  'DELETE',
]);

export const listPlatformLogsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(255).optional(),
  level: z.preprocess(emptyToUndefined, platformLogLevelEnum.optional()),
  method: z.preprocess(emptyToUndefined, platformLogMethodEnum.optional()),
  window: z.preprocess(
    (value) =>
      value === '' || value === undefined || value === null ? undefined : value,
    platformLogWindowEnum.default('24h'),
  ),
});

export type ListPlatformLogsQuery = z.infer<typeof listPlatformLogsSchema>;
