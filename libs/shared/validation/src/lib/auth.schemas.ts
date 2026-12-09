import { z } from 'zod';
import { NIGERIA_INDUSTRY_IDS } from '@saas/constants';
import { formatTenantSlug, normalizeSlugInput } from './slug.utils';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

const tenantSlugSchema = z
  .string()
  .min(3)
  .max(63)
  .regex(
    /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/,
    'Slug must be lowercase alphanumeric with hyphens',
  );

const industryIdSchema = z.enum(NIGERIA_INDUSTRY_IDS);

const registerBaseSchema = z.object({
  email: z.string().email().max(255),
  password: passwordSchema,
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  tenantName: z.string().min(2).max(255),
  tenantSlug: z.string().max(63).optional().or(z.literal('')),
  industryId: industryIdSchema,
});

export const registerFormSchema = registerBaseSchema.superRefine(
  (data, ctx) => {
    if (!data.tenantSlug?.trim()) {
      return;
    }

    const normalized = normalizeSlugInput(data.tenantSlug);
    const result = tenantSlugSchema.safeParse(normalized);
    if (!result.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          result.error.issues[0]?.message ??
          'Slug must be lowercase alphanumeric with hyphens',
        path: ['tenantSlug'],
      });
    }
  },
);

export const registerSchema = registerBaseSchema.extend({
  tenantSlug: tenantSlugSchema.optional(),
});

export const registerApiSchema = registerSchema.extend({
  website: z.string().max(200).optional(),
  startedAt: z.coerce.number().int().positive(),
  turnstileToken: z.string().trim().max(2048).optional(),
});

export function toRegisterInput(
  api: z.infer<typeof registerApiSchema>,
): RegisterInput {
  const {
    website: _website,
    startedAt: _startedAt,
    turnstileToken: _token,
    ...rest
  } = api;
  return registerSchema.parse(rest);
}

export function resolveTenantSlug(input: {
  tenantName: string;
  tenantSlug?: string;
}): string {
  const custom = input.tenantSlug?.trim();
  if (custom) {
    return tenantSlugSchema.parse(normalizeSlugInput(custom));
  }
  return formatTenantSlug(input.tenantName);
}

export function buildRegisterInput(
  form: z.infer<typeof registerFormSchema>,
): RegisterInput {
  const normalized = form.tenantSlug?.trim()
    ? normalizeSlugInput(form.tenantSlug)
    : undefined;

  if (normalized) {
    tenantSlugSchema.parse(normalized);
  }

  return registerSchema.parse({
    ...form,
    tenantSlug: normalized || undefined,
  });
}

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.boolean().default(false),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .email()
    .transform((value) => value.trim().toLowerCase()),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema,
});

export const resetPasswordFormSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const verifyEmailSchema = z.object({
  token: z.string().min(1),
});

export const resendVerificationSchema = z.object({
  email: z.string().email(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

export const wallpaperPreferenceSchema = z.object({
  source: z.enum(['none', 'preset', 'custom']),
  presetId: z.string().max(64).nullable().optional(),
  customUrl: z.string().max(2048).nullable().optional(),
});

export const updateUiPreferencesSchema = z.object({
  wallpaper: wallpaperPreferenceSchema,
});

export type RegisterFormInput = z.infer<typeof registerFormSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RegisterApiInput = z.infer<typeof registerApiSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ResetPasswordFormInput = z.infer<typeof resetPasswordFormSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type WallpaperPreferenceInput = z.infer<
  typeof wallpaperPreferenceSchema
>;
export type UpdateUiPreferencesInput = z.infer<
  typeof updateUiPreferencesSchema
>;
