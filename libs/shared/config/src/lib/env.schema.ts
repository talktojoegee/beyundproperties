import { z } from 'zod';

const optionalNonEmptyString = z.preprocess((val) => {
  if (val === undefined || val === null) {
    return undefined;
  }
  if (typeof val !== 'string') {
    return val;
  }
  const trimmed = val.trim();
  if (!trimmed || trimmed.startsWith('#')) {
    return undefined;
  }
  return trimmed;
}, z.string().optional());

const optionalEmail = z.preprocess((val) => {
  if (val === undefined || val === null || val === '') {
    return undefined;
  }
  return val;
}, z.string().email().optional());

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('14d'),
  JWT_REMEMBER_ME_EXPIRES_IN: z.string().default('14d'),
  APP_URL: z.string().url().default('http://localhost:4300'),
  API_URL: z.string().url().default('http://localhost:3000'),
  ROOT_DOMAIN: z.string().default('localhost'),
  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().default(1025),
  SMTP_FROM: z.string().email().default('noreply@saas-properties.local'),
  MAILTRAP_API_TOKEN: optionalNonEmptyString,
  MAILTRAP_INBOX_ID: optionalNonEmptyString,
  MAILTRAP_USE_SANDBOX: z.preprocess((val) => {
    if (val === undefined || val === null || val === '') {
      return undefined;
    }
    return val === true || val === 'true' || val === '1';
  }, z.boolean().optional()),
  MAILTRAP_FROM_EMAIL: optionalEmail,
  MAILTRAP_FROM_NAME: optionalNonEmptyString,
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  PAYSTACK_SECRET_KEY: z.string().optional(),
  PAYSTACK_PUBLIC_KEY: z.string().optional(),
  PAYSTACK_WEBHOOK_SECRET: z.string().optional(),
  BILLING_DEFAULT_PROVIDER: z.enum(['stripe', 'paystack']).default('stripe'),
  AI_DEFAULT_PROVIDER: z
    .enum(['openai', 'anthropic', 'google'])
    .default('openai'),
  OPENAI_API_KEY: optionalNonEmptyString,
  ANTHROPIC_API_KEY: optionalNonEmptyString,
  GOOGLE_AI_API_KEY: optionalNonEmptyString,
  CREATOR_TOKEN_ENCRYPTION_KEY: optionalNonEmptyString,
  CREATOR_FACEBOOK_APP_ID: optionalNonEmptyString,
  CREATOR_FACEBOOK_APP_SECRET: optionalNonEmptyString,
  CREATOR_INSTAGRAM_APP_ID: optionalNonEmptyString,
  CREATOR_INSTAGRAM_APP_SECRET: optionalNonEmptyString,
  CREATOR_LINKEDIN_CLIENT_ID: optionalNonEmptyString,
  CREATOR_LINKEDIN_CLIENT_SECRET: optionalNonEmptyString,
  CREATOR_X_CLIENT_ID: optionalNonEmptyString,
  CREATOR_X_CLIENT_SECRET: optionalNonEmptyString,
  CREATOR_TIKTOK_CLIENT_KEY: optionalNonEmptyString,
  CREATOR_TIKTOK_CLIENT_SECRET: optionalNonEmptyString,
  CREATOR_YOUTUBE_CLIENT_ID: optionalNonEmptyString,
  CREATOR_YOUTUBE_CLIENT_SECRET: optionalNonEmptyString,
  CREATOR_THREADS_APP_ID: optionalNonEmptyString,
  CREATOR_THREADS_APP_SECRET: optionalNonEmptyString,
  CREATOR_PINTEREST_APP_ID: optionalNonEmptyString,
  CREATOR_PINTEREST_APP_SECRET: optionalNonEmptyString,
  CREATOR_BLUESKY_SERVICE_URL: optionalNonEmptyString,
  AI_ENABLED: z.preprocess((val) => {
    if (val === undefined || val === null || val === '') {
      return true;
    }
    return val === true || val === 'true' || val === '1';
  }, z.boolean().default(true)),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Environment validation failed:\n${message}`);
  }
  return parsed.data;
}
