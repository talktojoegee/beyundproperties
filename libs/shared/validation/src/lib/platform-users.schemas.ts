import { z } from 'zod';

const emptyToUndefined = (value: unknown) =>
  value === '' || value === 'all' || value === undefined || value === null
    ? undefined
    : value;

export const platformUserVerifiedEnum = z.enum(['verified', 'unverified']);

export const platformUserSortEnum = z.enum([
  'lastLogin',
  'name',
  'created',
  'sessions',
]);

export const listPlatformUsersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(255).optional(),
  verified: z.preprocess(
    emptyToUndefined,
    platformUserVerifiedEnum.optional(),
  ),
  sort: z.preprocess(emptyToUndefined, platformUserSortEnum.optional()),
});

export type ListPlatformUsersQuery = z.infer<typeof listPlatformUsersSchema>;

export const platformSessionWindowEnum = z.enum([
  '15m',
  '1h',
  '24h',
  'all',
]);

export const listPlatformSessionsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(255).optional(),
  window: z.preprocess(
    (value) =>
      value === '' || value === undefined || value === null ? undefined : value,
    platformSessionWindowEnum.default('15m'),
  ),
});

export type ListPlatformSessionsQuery = z.infer<
  typeof listPlatformSessionsSchema
>;

export const platformAuthEventTypeEnum = z.enum([
  'login',
  'failed',
  'logout',
  'register',
]);

export const listPlatformAuthEventsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(255).optional(),
  type: z.preprocess(
    emptyToUndefined,
    platformAuthEventTypeEnum.optional(),
  ),
});

export type ListPlatformAuthEventsQuery = z.infer<
  typeof listPlatformAuthEventsSchema
>;
