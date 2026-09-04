import { z } from 'zod';
import { optionalQueryBoolean } from './crm.schemas';
import { paginationSchema } from './property.schemas';

export const leaveApplicationStatusEnum = z.enum([
  'pending',
  'approved',
  'rejected',
  'cancelled',
]);

export const listLeaveApplicationsSchema = paginationSchema.extend({
  status: leaveApplicationStatusEnum.optional(),
  mine: optionalQueryBoolean,
  pendingApprovals: optionalQueryBoolean,
});

export const createLeaveApplicationSchema = z.object({
  leaveType: z.string().min(1).max(100),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().max(1000).optional().nullable(),
});

export const updateLeaveApplicationStatusSchema = z.object({
  status: z.enum(['approved', 'rejected', 'cancelled']),
});

export const listLeaveCalendarSchema = z
  .object({
    month: z.coerce.number().int().min(1).max(12).optional(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    dateFrom: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    dateTo: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .refine(
    (value) =>
      (value.month !== undefined && value.year !== undefined) ||
      (value.dateFrom !== undefined && value.dateTo !== undefined),
    {
      message: 'Provide month and year, or dateFrom and dateTo',
    },
  );

export const listLeavePublicHolidaysSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const leaveGenderApplicabilityEnum = z.enum(['both', 'male', 'female']);
export const leaveAccrualFrequencyEnum = z.enum([
  'weekly',
  'monthly',
  'annual',
]);

const leaveTypePolicyFields = {
  name: z.string().min(1).max(100),
  defaultDays: z.coerce.number().min(0).max(365),
  isPaid: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isAccruable: z.boolean().optional(),
  genderApplicability: leaveGenderApplicabilityEnum.optional(),
  accrualFrequency: leaveAccrualFrequencyEnum.nullable().optional(),
  accrualDays: z.coerce.number().min(0.01).max(31).nullable().optional(),
};

function refineLeaveTypePolicy<
  T extends z.ZodType<{
    isAccruable?: boolean;
    accrualFrequency?: string | null;
    accrualDays?: number | null;
    defaultDays?: number;
  }>,
>(schema: T) {
  return schema.superRefine((data, ctx) => {
    const isAccruable = data.isAccruable ?? false;

    if (isAccruable) {
      if (!data.accrualFrequency) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Accrual frequency is required for accruable leave types',
          path: ['accrualFrequency'],
        });
      }
      if (data.accrualDays == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Accrual days are required for accruable leave types',
          path: ['accrualDays'],
        });
      }
    } else if (data.accrualFrequency || data.accrualDays != null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Accrual settings apply only to accruable leave types',
        path: ['isAccruable'],
      });
    }

    if (isAccruable && (data.defaultDays ?? 0) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Accruable leave types need an annual cap (default days)',
        path: ['defaultDays'],
      });
    }
  });
}

export const createLeaveTypeSchema = refineLeaveTypePolicy(
  z.object(leaveTypePolicyFields),
);

export const updateLeaveTypeSchema = refineLeaveTypePolicy(
  z.object(leaveTypePolicyFields).partial(),
);

export type ListLeaveApplicationsInput = z.infer<
  typeof listLeaveApplicationsSchema
>;
export type CreateLeaveApplicationInput = z.infer<
  typeof createLeaveApplicationSchema
>;
export type UpdateLeaveApplicationStatusInput = z.infer<
  typeof updateLeaveApplicationStatusSchema
>;
export type ListLeaveCalendarInput = z.infer<typeof listLeaveCalendarSchema>;
export type ListLeavePublicHolidaysInput = z.infer<
  typeof listLeavePublicHolidaysSchema
>;
export type CreateLeaveTypeInput = z.infer<typeof createLeaveTypeSchema>;
export type UpdateLeaveTypeInput = z.infer<typeof updateLeaveTypeSchema>;
