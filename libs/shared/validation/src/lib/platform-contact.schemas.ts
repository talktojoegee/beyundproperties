import { z } from 'zod';

export const submitPlatformContactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Enter a valid work email').max(160),
  company: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((value) => (value ? value : undefined)),
  message: z.string().trim().min(10, 'Message is too short').max(4000),
  turnstileToken: z.string().trim().min(1, 'Complete the security check'),
});

export type SubmitPlatformContactInput = z.infer<
  typeof submitPlatformContactSchema
>;
