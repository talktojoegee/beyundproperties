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

export const generatePropertyDescriptionImageSchema = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  dataBase64: z.string().min(1).max(1_800_000),
});

export const generatePropertyDescriptionSchema = z
  .object({
    purpose: z.enum(['property', 'listing']).optional(),
    title: z.string().max(255).optional(),
    kind: z.string().max(120).optional(),
    category: z.string().max(120).optional(),
    estate: z.string().max(255).optional(),
    addressLine1: z.string().max(255).optional(),
    city: z.string().max(120).optional(),
    state: z.string().max(120).optional(),
    country: z.string().max(8).optional(),
    bedrooms: z.number().min(0).max(50).optional(),
    bathrooms: z.number().min(0).max(50).optional(),
    areaSqft: z.number().min(0).max(1_000_000).optional(),
    yearBuilt: z.number().int().min(1800).max(2100).optional(),
    listingPrice: z.number().min(0).optional(),
    rentalPrice: z.number().min(0).optional(),
    amenities: z.array(z.string().max(80)).max(40).optional(),
    existingDescription: z.string().max(8000).optional(),
    images: z.array(generatePropertyDescriptionImageSchema).max(3).optional(),
  })
  .refine(
    (value) =>
      Boolean(
        value.title?.trim() ||
          value.kind?.trim() ||
          value.category?.trim() ||
          value.addressLine1?.trim() ||
          value.city?.trim() ||
          value.amenities?.length ||
          value.images?.length ||
          value.bedrooms != null ||
          value.listingPrice != null ||
          value.rentalPrice != null,
      ),
    {
      message:
        'Add a title, photos, amenities, or other property details before generating a description.',
    },
  );

export type AiChatInput = z.infer<typeof aiChatSchema>;
export type CreateAiConversationInput = z.infer<
  typeof createAiConversationSchema
>;
export type UpdateAiConversationInput = z.infer<
  typeof updateAiConversationSchema
>;
export type ConfirmAiActionInput = z.infer<typeof confirmAiActionSchema>;
export type UpdateAiSettingsInput = z.infer<typeof updateAiSettingsSchema>;
export type GeneratePropertyDescriptionInput = z.infer<
  typeof generatePropertyDescriptionSchema
>;
