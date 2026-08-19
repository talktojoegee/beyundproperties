import { z } from 'zod';

export const platformReportTypeEnum = z.enum([
  'executive',
  'tenants',
  'billing',
  'users',
  'auth',
  'ops',
  'admins',
]);

export const platformReportFormatEnum = z.enum(['pdf', 'xlsx']);

export const platformReportWindowEnum = z.enum(['7d', '30d', '90d']);

export const generatePlatformReportSchema = z.object({
  type: platformReportTypeEnum,
  format: platformReportFormatEnum,
  window: platformReportWindowEnum.default('30d'),
});

export type GeneratePlatformReportInput = z.infer<
  typeof generatePlatformReportSchema
>;
export type PlatformReportType = z.infer<typeof platformReportTypeEnum>;
export type PlatformReportFormat = z.infer<typeof platformReportFormatEnum>;
export type PlatformReportWindow = z.infer<typeof platformReportWindowEnum>;
