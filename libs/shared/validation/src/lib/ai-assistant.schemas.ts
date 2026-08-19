import { z } from 'zod';

export const aiChatContextSchema = z.object({
  module: z.string().max(120).optional(),
  recordType: z.string().max(120).optional(),
  recordId: z.string().uuid().optional(),
});

export const aiChatSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().min(1).max(8000),
  context: aiChatContextSchema.optional(),
});

export const createAiConversationSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  context: aiChatContextSchema.optional(),
});

export const updateAiConversationSchema = z.object({
  title: z.string().min(1).max(255).optional(),
});

export const confirmAiActionSchema = z.object({
  confirmed: z.boolean(),
});

export const updateAiSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  provider: z.enum(['openai', 'anthropic', 'google']).optional(),
  model: z.string().min(1).max(120).optional(),
  monthlyRequestLimit: z.number().int().min(0).max(1_000_000).optional(),
  monthlyTokenLimit: z.number().int().min(0).max(100_000_000).optional(),
  requireConfirmationForWrite: z.boolean().optional(),
  requireConfirmationForSensitive: z.boolean().optional(),
  allowDestructiveActions: z.boolean().optional(),
  allowedTools: z.array(z.string().max(120)).optional(),
  retentionDays: z.number().int().min(1).max(3650).optional(),
});

export type AiChatInput = z.infer<typeof aiChatSchema>;
export type CreateAiConversationInput = z.infer<typeof createAiConversationSchema>;
export type UpdateAiConversationInput = z.infer<typeof updateAiConversationSchema>;
export type ConfirmAiActionInput = z.infer<typeof confirmAiActionSchema>;
export type UpdateAiSettingsInput = z.infer<typeof updateAiSettingsSchema>;
