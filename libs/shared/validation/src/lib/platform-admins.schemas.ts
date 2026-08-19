import { z } from 'zod';

const emptyToUndefined = (value: unknown) =>
  value === '' || value === 'all' || value === undefined || value === null
    ? undefined
    : value;

export const platformAdminStatusEnum = z.enum(['active', 'suspended']);

export const listPlatformAdminsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(255).optional(),
  status: z.preprocess(emptyToUndefined, platformAdminStatusEnum.optional()),
});

export type ListPlatformAdminsQuery = z.infer<typeof listPlatformAdminsSchema>;

export const createPlatformAdminSchema = z.object({
  email: z.string().email().max(255),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  password: z.string().min(8).max(128),
  roleIds: z.array(z.string().uuid()).min(1).max(8),
  status: platformAdminStatusEnum.default('active'),
});

export type CreatePlatformAdminInput = z.infer<typeof createPlatformAdminSchema>;

export const updatePlatformAdminSchema = z
  .object({
    firstName: z.string().trim().min(1).max(100).optional(),
    lastName: z.string().trim().min(1).max(100).optional(),
    status: platformAdminStatusEnum.optional(),
    roleIds: z.array(z.string().uuid()).min(1).max(8).optional(),
    password: z.string().min(8).max(128).optional(),
  })
  .refine(
    (value) =>
      value.firstName !== undefined ||
      value.lastName !== undefined ||
      value.status !== undefined ||
      value.roleIds !== undefined ||
      value.password !== undefined,
    { message: 'Provide at least one field to update' },
  );

export type UpdatePlatformAdminInput = z.infer<typeof updatePlatformAdminSchema>;

export const platformAdminActivityActionEnum = z.enum([
  'login',
  'password_changed',
  'profile_updated',
  'role_updated',
  'status_changed',
  'account_created',
  'sessions_revoked',
]);

export const listPlatformAdminActivitySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.preprocess(emptyToUndefined, platformAdminActivityActionEnum.optional()),
});

export type ListPlatformAdminActivityQuery = z.infer<
  typeof listPlatformAdminActivitySchema
>;

export const changePlatformAdminPasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128).optional(),
    newPassword: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
    revokeOtherSessions: z.boolean().default(true),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type ChangePlatformAdminPasswordInput = z.infer<
  typeof changePlatformAdminPasswordSchema
>;
