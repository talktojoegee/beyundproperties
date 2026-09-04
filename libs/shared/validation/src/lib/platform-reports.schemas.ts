import { z } from 'zod';

export const platformReportTypeEnum = z.enum([
  'executive',
  'tenants',
  'billing',
  'users',
  'auth',
  'ops',
  'admins',
  'studio',
  'addon_sales',
]);

export const platformReportFormatEnum = z.enum(['pdf', 'xlsx']);

export const platformReportWindowEnum = z.enum(['7d', '30d', '90d']);

const yyyyMmDd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

const reportRangeFields = {
  window: platformReportWindowEnum.default('30d'),
  dateFrom: yyyyMmDd.optional(),
  dateTo: yyyyMmDd.optional(),
};

function refineReportRange(
  value: { dateFrom?: string; dateTo?: string },
  ctx: z.RefinementCtx,
) {
  const hasFrom = Boolean(value.dateFrom);
  const hasTo = Boolean(value.dateTo);
  if (hasFrom !== hasTo) {
    ctx.addIssue({
      code: 'custom',
      message: 'Provide both dateFrom and dateTo, or neither',
      path: hasFrom ? ['dateTo'] : ['dateFrom'],
    });
  }
  if (hasFrom && hasTo && value.dateFrom! > value.dateTo!) {
    ctx.addIssue({
      code: 'custom',
      message: 'dateFrom must be on or before dateTo',
      path: ['dateFrom'],
    });
  }
}

export const generatePlatformReportSchema = z
  .object({
    type: platformReportTypeEnum,
    format: platformReportFormatEnum,
    ...reportRangeFields,
  })
  .superRefine(refineReportRange);

export const previewPlatformReportSchema = z
  .object({
    type: platformReportTypeEnum,
    ...reportRangeFields,
  })
  .superRefine(refineReportRange);

export type GeneratePlatformReportInput = z.infer<
  typeof generatePlatformReportSchema
>;
export type PreviewPlatformReportInput = z.infer<
  typeof previewPlatformReportSchema
>;
export type PlatformReportType = z.infer<typeof platformReportTypeEnum>;
export type PlatformReportFormat = z.infer<typeof platformReportFormatEnum>;
export type PlatformReportWindow = z.infer<typeof platformReportWindowEnum>;
