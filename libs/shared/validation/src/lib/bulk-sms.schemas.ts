import { z } from 'zod';

export const bulkSmsRecurrenceEnum = z.enum(['ONCE', 'WEEKLY']);

export const createPhoneGroupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phoneNumbers: z.string().min(1),
});

export const updatePhoneGroupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phoneNumbers: z.string().min(1),
});

export const createSenderIdSchema = z.object({
  senderId: z.string().trim().min(2).max(11),
  purpose: z.string().trim().min(5),
});

export const previewBulkSmsSchema = z.object({
  message: z.string().min(1),
  senderId: z.string().min(1),
  phoneGroupIds: z.array(z.string().uuid()).optional(),
  phoneNumbers: z.string().optional(),
});

export const sendBulkSmsSchema = previewBulkSmsSchema.extend({
  retailPrice: z.coerce.number().min(0),
  pages: z.coerce.number().int().min(1),
  persons: z.coerce.number().int().min(1),
  phoneNumbersResolved: z.string().min(1),
});

export const scheduleBulkSmsSchema = previewBulkSmsSchema.extend({
  scheduledAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
  recurrence: bulkSmsRecurrenceEnum,
  recurrenceDays: z.array(z.coerce.number().int().min(0).max(6)).optional(),
});

export const verifyWalletTopUpSchema = z.object({
  reference: z.string().min(1),
  amount: z.coerce.number().min(100),
});

export const bulkSmsPaginationSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
});
