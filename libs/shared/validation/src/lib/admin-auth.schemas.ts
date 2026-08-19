import { z } from 'zod';

export const adminLoginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(255),
});

export const adminRefreshSchema = z.object({
  refreshToken: z.string().min(1).max(4000),
});

