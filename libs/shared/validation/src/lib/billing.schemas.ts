import { z } from 'zod';

const billingProviderSchema = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.enum(['stripe', 'paystack']).optional(),
);

export const checkoutSchema = z.object({
  addonSlug: z.string().min(1).max(63),
  provider: billingProviderSchema,
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
