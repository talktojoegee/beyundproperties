import { z } from 'zod';

export const supportTicketCategoryEnum = z.enum([
  'billing',
  'technical',
  'account',
  'creative_studio',
  'addon',
  'other',
]);

export const supportTicketPriorityEnum = z.enum([
  'low',
  'normal',
  'high',
  'urgent',
]);

export const supportTicketStatusEnum = z.enum([
  'open',
  'awaiting_customer',
  'awaiting_support',
  'resolved',
  'closed',
]);

export const createSupportTicketSchema = z.object({
  subject: z.string().trim().min(3).max(200),
  body: z.string().trim().min(10).max(8000),
  category: supportTicketCategoryEnum.default('other'),
  priority: supportTicketPriorityEnum.default('normal'),
});

export const replySupportTicketSchema = z.object({
  body: z.string().trim().min(1).max(8000),
  isInternalNote: z.boolean().optional().default(false),
});

export const updateSupportTicketSchema = z.object({
  status: supportTicketStatusEnum.optional(),
  priority: supportTicketPriorityEnum.optional(),
  category: supportTicketCategoryEnum.optional(),
  assignedAdminUserId: z.string().uuid().nullable().optional(),
});

export const listSupportTicketsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  status: supportTicketStatusEnum.optional(),
  category: supportTicketCategoryEnum.optional(),
  priority: supportTicketPriorityEnum.optional(),
  tenantId: z.string().uuid().optional(),
});

export type CreateSupportTicketInput = z.infer<
  typeof createSupportTicketSchema
>;
export type ReplySupportTicketInput = z.infer<typeof replySupportTicketSchema>;
export type UpdateSupportTicketInput = z.infer<
  typeof updateSupportTicketSchema
>;
export type ListSupportTicketsInput = z.infer<typeof listSupportTicketsSchema>;
