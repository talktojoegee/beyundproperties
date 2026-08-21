import { CALENDAR_ENTRY_CATEGORIES } from '@saas/constants';
import { z } from 'zod';

const calendarEntryTypeSchema = z.enum(['event', 'reminder']);

const calendarEntryCategoryValues = CALENDAR_ENTRY_CATEGORIES.map(
  (item) => item.value,
) as [
  (typeof CALENDAR_ENTRY_CATEGORIES)[number]['value'],
  ...(typeof CALENDAR_ENTRY_CATEGORIES)[number]['value'][],
];

const calendarEntryCategorySchema = z.enum(calendarEntryCategoryValues);

function calendarEntryDateRangeRefine<
  T extends { startAt?: string; endAt?: string },
>(value: T) {
  if (value.startAt === undefined || value.endAt === undefined) {
    return true;
  }
  return new Date(value.endAt) >= new Date(value.startAt);
}

export const createCalendarEntrySchema = z
  .object({
    title: z.string().trim().min(1).max(255),
    description: z.string().trim().max(5000).optional(),
    type: calendarEntryTypeSchema.default('event'),
    category: calendarEntryCategorySchema.default('work'),
    startAt: z.string().datetime({ offset: true }),
    endAt: z.string().datetime({ offset: true }),
    allDay: z.boolean().default(false),
    location: z.string().trim().max(255).optional(),
    reminderMinutesBefore: z
      .number()
      .int()
      .min(0)
      .max(10_080)
      .nullable()
      .optional(),
    color: z.string().trim().max(32).optional(),
  })
  .refine(calendarEntryDateRangeRefine, {
    message: 'End time must be after start time',
    path: ['endAt'],
  });

export const updateCalendarEntrySchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().trim().max(5000).optional(),
    type: calendarEntryTypeSchema.optional(),
    category: calendarEntryCategorySchema.optional(),
    startAt: z.string().datetime({ offset: true }).optional(),
    endAt: z.string().datetime({ offset: true }).optional(),
    allDay: z.boolean().optional(),
    location: z.string().trim().max(255).optional(),
    reminderMinutesBefore: z
      .number()
      .int()
      .min(0)
      .max(10_080)
      .nullable()
      .optional(),
    color: z.string().trim().max(32).optional(),
  })
  .refine(calendarEntryDateRangeRefine, {
    message: 'End time must be after start time',
    path: ['endAt'],
  });

/** Client form schema — accepts datetime-local / date input strings. */
export const calendarEntryFormSchema = z
  .object({
    title: z.string().trim().min(1).max(255),
    description: z.string().trim().max(5000).optional(),
    type: calendarEntryTypeSchema.default('event'),
    category: calendarEntryCategorySchema.default('work'),
    startAt: z.string().trim().min(1),
    endAt: z.string().trim().min(1),
    allDay: z.boolean().default(false),
    location: z.string().trim().max(255).optional(),
    reminderMinutesBefore: z
      .number()
      .int()
      .min(0)
      .max(10_080)
      .nullable()
      .optional(),
  })
  .refine((value) => new Date(value.endAt) >= new Date(value.startAt), {
    message: 'End time must be after start time',
    path: ['endAt'],
  });

export const listCalendarEntriesSchema = z.object({
  from: z.string().datetime({ offset: true }),
  to: z.string().datetime({ offset: true }),
});

export const listCalendarPublicHolidaysSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
});

export type CreateCalendarEntryInput = z.infer<
  typeof createCalendarEntrySchema
>;
export type UpdateCalendarEntryInput = z.infer<
  typeof updateCalendarEntrySchema
>;
export type ListCalendarEntriesInput = z.infer<
  typeof listCalendarEntriesSchema
>;
export type ListCalendarPublicHolidaysInput = z.infer<
  typeof listCalendarPublicHolidaysSchema
>;
