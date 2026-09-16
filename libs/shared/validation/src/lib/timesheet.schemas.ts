import { z } from 'zod';
import { TIMESHEET_PERIOD_STATUSES } from '@saas/constants';

const periodStatusValues = TIMESHEET_PERIOD_STATUSES.map((s) => s.value) as [
  (typeof TIMESHEET_PERIOD_STATUSES)[number]['value'],
  ...(typeof TIMESHEET_PERIOD_STATUSES)[number]['value'][],
];

export const listTimesheetPeriodsSchema = z.object({
  scope: z.enum(['mine', 'team', 'all']).optional().default('mine'),
  status: z.enum(periodStatusValues).optional(),
  employeeId: z.string().uuid().optional(),
  periodStart: z.string().date().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export type ListTimesheetPeriodsInput = z.infer<
  typeof listTimesheetPeriodsSchema
>;

export const getTimesheetPeriodQuerySchema = z.object({
  periodStart: z.string().date().optional(),
  employeeId: z.string().uuid().optional(),
});

export type GetTimesheetPeriodQueryInput = z.infer<
  typeof getTimesheetPeriodQuerySchema
>;

export const submitTimesheetPeriodSchema = z.object({
  employeeNote: z.string().trim().max(500).optional().nullable(),
});

export type SubmitTimesheetPeriodInput = z.infer<
  typeof submitTimesheetPeriodSchema
>;

export const reviewTimesheetPeriodSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  reviewNote: z.string().trim().max(500).optional().nullable(),
});

export type ReviewTimesheetPeriodInput = z.infer<
  typeof reviewTimesheetPeriodSchema
>;

export const createTimesheetManualEntrySchema = z
  .object({
    employeeId: z.string().uuid().optional(),
    workDate: z.string().date(),
    startAt: z.string().datetime(),
    endAt: z.string().datetime(),
    breakMinutes: z.coerce
      .number()
      .int()
      .min(0)
      .max(12 * 60)
      .default(0),
    note: z.string().trim().max(500).optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (new Date(value.endAt).getTime() <= new Date(value.startAt).getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'End time must be after start time.',
        path: ['endAt'],
      });
    }
  });

export type CreateTimesheetManualEntryInput = z.infer<
  typeof createTimesheetManualEntrySchema
>;

export const listTimesheetEntriesSchema = z.object({
  employeeId: z.string().uuid().optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(500).optional().default(50),
});

export type ListTimesheetEntriesInput = z.infer<
  typeof listTimesheetEntriesSchema
>;

export const timesheetReportQuerySchema = z.object({
  from: z.string().date(),
  to: z.string().date(),
  departmentId: z.string().uuid().optional(),
});

export type TimesheetReportQueryInput = z.infer<
  typeof timesheetReportQuerySchema
>;

export const updateTimesheetSettingsSchema = z.object({
  weekStartsOn: z.union([z.literal(0), z.literal(1), z.literal(6)]).optional(),
  standardDailyMinutes: z.coerce
    .number()
    .int()
    .min(60)
    .max(24 * 60)
    .optional(),
  overtimeDailyMinutes: z.coerce
    .number()
    .int()
    .min(60)
    .max(24 * 60)
    .optional(),
  overtimeWeeklyMinutes: z.coerce
    .number()
    .int()
    .min(60)
    .max(7 * 24 * 60)
    .optional(),
  overtimeMultiplier: z.coerce.number().min(1).max(3).optional(),
  requireManagerApproval: z.boolean().optional(),
  allowManualEntries: z.boolean().optional(),
  timezone: z.string().trim().min(3).max(64).optional(),
});

export type UpdateTimesheetSettingsInput = z.infer<
  typeof updateTimesheetSettingsSchema
>;
