import { z } from 'zod';

const billingProviderSchema = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.enum(['stripe', 'paystack']).optional(),
);

export const checkoutSchema = z.object({
  addonSlug: z.string().min(1).max(63),
  termMonths: z.coerce
    .number()
    .refine((value): value is 1 | 3 | 6 | 12 => [1, 3, 6, 12].includes(value), {
      message: 'Choose 1, 3, 6, or 12 months',
    })
    .default(1),
  provider: billingProviderSchema,
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

const emptyToUndefined = (value: unknown) =>
  value === '' || value === 'all' || value === undefined || value === null
    ? undefined
    : value;

export const platformBillingLedgerStatusEnum = z.enum([
  'active',
  'trial',
  'expired',
  'cancelled',
]);

export const platformBillingLedgerProviderEnum = z.enum([
  'paystack',
  'stripe',
  'none',
]);

export const platformBillingLedgerWindowEnum = z.enum([
  'updated-30d',
  'expiring-14d',
  'expiring-30d',
  'overdue',
]);

export const platformBillingLedgerSortEnum = z.enum([
  'updated',
  'mrr',
  'tenant',
  'end',
]);

export const listPlatformBillingLedgerSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(255).optional(),
  status: z.preprocess(
    emptyToUndefined,
    platformBillingLedgerStatusEnum.optional(),
  ),
  provider: z.preprocess(
    emptyToUndefined,
    platformBillingLedgerProviderEnum.optional(),
  ),
  addon: z.preprocess(emptyToUndefined, z.string().trim().max(63).optional()),
  window: z.preprocess(
    emptyToUndefined,
    platformBillingLedgerWindowEnum.optional(),
  ),
  sort: z.preprocess(
    emptyToUndefined,
    platformBillingLedgerSortEnum.optional(),
  ),
});

export type ListPlatformBillingLedgerQuery = z.infer<
  typeof listPlatformBillingLedgerSchema
>;
