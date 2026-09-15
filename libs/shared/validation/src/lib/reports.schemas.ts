import { z } from 'zod';

const yyyyMmDd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const reportsWindowEnum = z.enum([
  '7d',
  '30d',
  '90d',
  'month',
  'custom',
]);

export const reportsFormatEnum = z.enum(['pdf', 'xlsx']);

export const reportsViewModeEnum = z.enum(['overview', 'detail']);

function refineDateBounds(
  value: { dateFrom?: string; dateTo?: string },
  ctx: z.RefinementCtx,
) {
  if (!value.dateFrom || !value.dateTo) {
    ctx.addIssue({
      code: 'custom',
      message: 'dateFrom and dateTo are required',
      path: ['dateFrom'],
    });
    return;
  }
  if (value.dateFrom > value.dateTo) {
    ctx.addIssue({
      code: 'custom',
      message: 'dateFrom must be on or before dateTo',
      path: ['dateFrom'],
    });
  }
}

export const reportsAnalyticsQuerySchema = z
  .object({
    dateFrom: yyyyMmDd,
    dateTo: yyyyMmDd,
    /** Comma-separated addon slugs; empty = all active reportable modules */
    modules: z.string().optional(),
  })
  .superRefine(refineDateBounds);

export const reportsDetailQuerySchema = z
  .object({
    module: z.string().min(1),
    dateFrom: yyyyMmDd,
    dateTo: yyyyMmDd,
    status: z.string().optional(),
    search: z.string().max(200).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(200).default(50),
  })
  .superRefine(refineDateBounds);

export const generateTenantReportSchema = z
  .object({
    format: reportsFormatEnum,
    mode: reportsViewModeEnum.default('overview'),
    dateFrom: yyyyMmDd,
    dateTo: yyyyMmDd,
    modules: z.array(z.string().min(1)).max(40).optional(),
    /** Required when mode is detail */
    module: z.string().min(1).optional(),
    status: z.string().optional(),
    search: z.string().max(200).optional(),
  })
  .superRefine((value, ctx) => {
    refineDateBounds(value, ctx);
    if (value.mode === 'detail' && !value.module) {
      ctx.addIssue({
        code: 'custom',
        message: 'module is required for detail exports',
        path: ['module'],
      });
    }
  });

export type ReportsAnalyticsQuery = z.infer<typeof reportsAnalyticsQuerySchema>;
export type ReportsDetailQuery = z.infer<typeof reportsDetailQuerySchema>;
export type GenerateTenantReportInput = z.infer<
  typeof generateTenantReportSchema
>;
