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

export const createLeaveTypeSchema = z.object({
  name: z.string().min(1).max(100),
  defaultDays: z.coerce.number().min(0).max(365),
  isPaid: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const updateLeaveTypeSchema = createLeaveTypeSchema.partial();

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
