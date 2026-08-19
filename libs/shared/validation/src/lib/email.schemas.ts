import { z } from 'zod';
import {
  EMAIL_TEMPLATE_CATEGORIES,
  EMAIL_TRIGGER_KEYS,
} from '@saas/constants';

const emailTriggerKeySchema = z.enum(EMAIL_TRIGGER_KEYS);
const emailTemplateCategorySchema = z.enum(EMAIL_TEMPLATE_CATEGORIES);

export const listEmailTemplatesSchema = z.object({
  category: z.preprocess(
    (value) => (value === '' || value === 'all' ? undefined : value),
    emailTemplateCategorySchema.optional(),
  ),
  triggerKey: z.preprocess(
    (value) => (value === '' || value === 'all' ? undefined : value),
    emailTriggerKeySchema.optional(),
  ),
  search: z.string().max(255).optional(),
});

export const updateEmailTemplateSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional().nullable(),
  category: emailTemplateCategorySchema.optional(),
  subject: z.string().min(1).max(500).optional(),
  preheader: z.string().max(255).optional().nullable(),
  htmlBody: z.string().min(1).optional(),
  textBody: z.string().max(20000).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const updateEmailAutomationSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional().nullable(),
  templateId: z.string().uuid().optional(),
  isActive: z.boolean().optional(),
  delayMinutes: z.coerce.number().int().min(0).max(10_080).optional(),
});

export const previewEmailTemplateSchema = z.object({
  templateId: z.string().uuid().optional(),
  triggerKey: emailTriggerKeySchema.optional(),
  variables: z.record(z.string(), z.string()).optional(),
});

export const sendTestEmailSchema = z.object({
  templateId: z.string().uuid(),
  to: z.string().email().max(255),
  variables: z.record(z.string(), z.string()).optional(),
});

export const listEmailDeliveryLogsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  triggerKey: z.preprocess(
    (value) => (value === '' || value === 'all' ? undefined : value),
    emailTriggerKeySchema.optional(),
  ),
  status: z.preprocess(
    (value) => (value === '' || value === 'all' ? undefined : value),
    z.enum(['sent', 'failed', 'skipped']).optional(),
  ),
  search: z.string().max(255).optional(),
});

export type ListEmailTemplatesQuery = z.infer<typeof listEmailTemplatesSchema>;
export type UpdateEmailTemplateInput = z.infer<typeof updateEmailTemplateSchema>;
export type UpdateEmailAutomationInput = z.infer<
  typeof updateEmailAutomationSchema
>;
export type PreviewEmailTemplateInput = z.infer<
  typeof previewEmailTemplateSchema
>;
export type SendTestEmailInput = z.infer<typeof sendTestEmailSchema>;
export type ListEmailDeliveryLogsQuery = z.infer<
  typeof listEmailDeliveryLogsSchema
>;
