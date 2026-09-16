import { z } from 'zod';
import { paginationSchema } from './property.schemas';

export const creatorSocialPlatformSchema = z.enum([
  'facebook',
  'instagram',
  'linkedin',
  'x',
  'tiktok',
  'youtube',
  'threads',
  'pinterest',
  'bluesky',
]);

export const creatorPostStatusSchema = z.enum([
  'draft',
  'pending_review',
  'approved',
  'scheduled',
  'publishing',
  'published',
  'failed',
  'cancelled',
]);

export const creatorPostMediaInputSchema = z.object({
  mediaAssetId: z.string().uuid().optional(),
  url: z.string().url().max(500).optional(),
  mimeType: z.string().max(120).optional(),
  sortOrder: z.number().int().min(0).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const creatorPostVariantInputSchema = z.object({
  platform: creatorSocialPlatformSchema,
  caption: z.string().max(10000).optional(),
  hook: z.string().max(2000).optional(),
  hashtags: z.array(z.string().max(100)).max(50).optional(),
  platformSettings: z.record(z.string(), z.unknown()).optional(),
  media: z.array(creatorPostMediaInputSchema).max(20).optional(),
});

export const createCreatorPostSchema = z.object({
  title: z.string().max(255).optional(),
  contentType: z.string().max(32).default('post'),
  status: creatorPostStatusSchema.default('draft'),
  scheduledAt: z.string().datetime().optional(),
  variants: z.array(creatorPostVariantInputSchema).min(1),
  targetAccountIds: z.array(z.string().uuid()).optional(),
  campaignId: z.string().uuid().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const updateCreatorPostSchema = z.object({
  title: z.string().max(255).optional(),
  contentType: z.string().max(32).optional(),
  status: creatorPostStatusSchema.optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  variants: z.array(creatorPostVariantInputSchema).optional(),
  targetAccountIds: z.array(z.string().uuid()).optional(),
  campaignId: z.string().uuid().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const listCreatorPostsSchema = paginationSchema.extend({
  status: creatorPostStatusSchema.optional(),
  platform: creatorSocialPlatformSchema.optional(),
  contentType: z.string().max(32).optional(),
  /**
   * studio — Image / Video / Audio Studio generations
   * library — Create Content, AI Writer, Ideas, Repurpose, etc.
   */
  origin: z.enum(['studio', 'library']).optional(),
});

export const generateCreatorContentSchema = z
  .object({
    topic: z.string().max(2000).optional(),
    audience: z.string().max(500).optional(),
    objective: z.string().max(500).optional(),
    tone: z.string().max(200).optional(),
    callToAction: z.string().max(500).optional(),
    keywords: z.array(z.string().max(100)).max(20).optional(),
    platforms: z.array(creatorSocialPlatformSchema).min(1).max(9),
    mode: z
      .enum(['full', 'caption', 'hook', 'hashtags', 'adapt', 'from_source'])
      .default('full'),
    sourceText: z.string().max(20000).optional(),
    sourceType: z.enum(['text', 'post', 'url']).optional(),
    sourceUrl: z.string().url().max(2000).optional(),
    sourcePostId: z.string().uuid().optional(),
    sourceCategory: z.string().max(200).optional(),
    sourceAngle: z.string().max(200).optional(),
    language: z.string().max(32).optional(),
    saveAsDraft: z.boolean().default(false),
    title: z.string().max(255).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.mode === 'adapt' || data.mode === 'from_source') {
      if (!data.sourceText?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Source content is required',
          path: ['sourceText'],
        });
      }
      return;
    }
    if (!data.topic?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Topic is required',
        path: ['topic'],
      });
    }
  });

export const extractCreatorSourceSchema = z.object({
  url: z.string().url().max(2000),
});

export type ExtractCreatorSourceInput = z.infer<
  typeof extractCreatorSourceSchema
>;

export type CreateCreatorPostInput = z.infer<typeof createCreatorPostSchema>;
export type UpdateCreatorPostInput = z.infer<typeof updateCreatorPostSchema>;
export type ListCreatorPostsInput = z.infer<typeof listCreatorPostsSchema>;
export type GenerateCreatorContentInput = z.infer<
  typeof generateCreatorContentSchema
>;

export const creatorIdeaBrainstormModeSchema = z.enum([
  'balanced',
  'educational',
  'engagement',
  'promotional',
  'thought_leadership',
  'seasonal',
  'content_series',
]);

export const generateCreatorContentIdeasSchema = z.object({
  niche: z.string().min(2).max(500),
  audience: z.string().max(500).optional(),
  objective: z.string().max(500).optional(),
  tone: z.string().max(200).optional(),
  keywords: z.array(z.string().max(100)).max(20).optional(),
  platforms: z.array(creatorSocialPlatformSchema).min(1).max(9),
  ideaCount: z.number().int().min(3).max(24).default(12),
  brainstormMode: creatorIdeaBrainstormModeSchema.default('balanced'),
  includeIntelligence: z.boolean().default(true),
  language: z.string().max(32).optional(),
});

export type GenerateCreatorContentIdeasInput = z.infer<
  typeof generateCreatorContentIdeasSchema
>;

export const updateCreatorSettingsSchema = z.object({
  timezone: z.string().min(1).optional(),
  onboardingStep: z.number().int().min(0).max(8).optional(),
  featureFlags: z.record(z.string(), z.boolean()).optional(),
  aiPermissionLevel: z.string().min(1).optional(),
});

export const updateCreatorBrandKitSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  voice: z.record(z.string(), z.unknown()).optional(),
  colors: z.array(z.unknown()).optional(),
  fonts: z.record(z.string(), z.unknown()).optional(),
  logos: z.record(z.string(), z.unknown()).optional(),
  contentRules: z.record(z.string(), z.unknown()).optional(),
});

export const createCreatorSocialGroupSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
  color: z.string().max(32).optional(),
  accountIds: z.array(z.string().uuid()).optional(),
});

export const updateCreatorSocialGroupSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(500).nullable().optional(),
  color: z.string().max(32).nullable().optional(),
});

export const setCreatorSocialGroupMembersSchema = z.object({
  accountIds: z.array(z.string().uuid()),
});

export const creatorOAuthCallbackSchema = z.object({
  code: z.string().min(1),
  state: z.string().min(1),
});

export const creatorOAuthStartSchema = z.object({
  accountId: z.string().uuid().optional(),
});

export const scheduleCreatorPostSchema = z.object({
  scheduledAt: z.string().datetime().optional(),
  useNextSlot: z.boolean().default(false),
  platform: creatorSocialPlatformSchema.optional(),
  accountId: z.string().uuid().optional(),
  targetIds: z.array(z.string().uuid()).optional(),
});

export const publishCreatorPostSchema = z.object({
  targetIds: z.array(z.string().uuid()).optional(),
  processImmediately: z.boolean().default(true),
});

export const listCreatorCalendarSchema = z.object({
  from: z.string().datetime(),
  to: z.string().datetime(),
});

export const createCreatorScheduleSlotSchema = z.object({
  platform: creatorSocialPlatformSchema.optional(),
  accountId: z.string().uuid().optional(),
  label: z.string().max(120).optional(),
  dayOfWeek: z.number().int().min(0).max(6),
  timeLocal: z.string().regex(/^\d{2}:\d{2}$/),
  timezone: z.string().max(64).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const updateCreatorScheduleSlotSchema =
  createCreatorScheduleSlotSchema.partial();

export const nextCreatorSlotSchema = z.object({
  platform: creatorSocialPlatformSchema.optional(),
  accountId: z.string().uuid().optional(),
});

export const creatorAgentChatSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().min(1).max(8000),
});

export const confirmCreatorAgentActionSchema = z.object({
  confirmed: z.boolean(),
});

export const listCreatorEngagementSchema = paginationSchema.extend({
  status: z
    .enum(['unread', 'read', 'replied', 'archived', 'hidden'])
    .optional(),
  platform: creatorSocialPlatformSchema.optional(),
  type: z.enum(['comment', 'mention', 'dm', 'reply']).optional(),
  accountId: z.string().uuid().optional(),
  search: z.string().max(200).optional(),
});

export const updateCreatorEngagementSchema = z.object({
  status: z.enum(['read', 'archived', 'hidden']),
});

export const replyCreatorEngagementSchema = z.object({
  message: z.string().min(1).max(2000),
});

export type ScheduleCreatorPostInput = z.infer<
  typeof scheduleCreatorPostSchema
>;
export type PublishCreatorPostInput = z.infer<typeof publishCreatorPostSchema>;
export type ListCreatorCalendarInput = z.infer<
  typeof listCreatorCalendarSchema
>;
export type CreateCreatorScheduleSlotInput = z.infer<
  typeof createCreatorScheduleSlotSchema
>;
export type UpdateCreatorScheduleSlotInput = z.infer<
  typeof updateCreatorScheduleSlotSchema
>;
export type NextCreatorSlotInput = z.infer<typeof nextCreatorSlotSchema>;
export type CreatorAgentChatInput = z.infer<typeof creatorAgentChatSchema>;
export type ConfirmCreatorAgentActionInput = z.infer<
  typeof confirmCreatorAgentActionSchema
>;
export type ListCreatorEngagementInput = z.infer<
  typeof listCreatorEngagementSchema
>;
export type UpdateCreatorEngagementInput = z.infer<
  typeof updateCreatorEngagementSchema
>;
export type ReplyCreatorEngagementInput = z.infer<
  typeof replyCreatorEngagementSchema
>;

export const creatorAnalyticsRangeSchema = z.enum([
  'today',
  'yesterday',
  '7d',
  '30d',
  '90d',
  'custom',
]);

export const listCreatorAnalyticsSchema = z.object({
  range: creatorAnalyticsRangeSchema.default('30d'),
});

export const listCreatorAnalyticsPostsSchema =
  listCreatorAnalyticsSchema.extend({
    limit: z.coerce.number().int().min(1).max(50).default(10),
    sort: z.enum(['engagement', 'published']).default('engagement'),
  });

export type ListCreatorAnalyticsSchemaInput = z.infer<
  typeof listCreatorAnalyticsSchema
>;
export type ListCreatorAnalyticsPostsInput = z.infer<
  typeof listCreatorAnalyticsPostsSchema
>;

export const rejectCreatorPostSchema = z.object({
  reason: z.string().max(1000).optional(),
});

export const approveCreatorPostSchema = z.object({
  note: z.string().max(1000).optional(),
});

export const creatorCampaignStatusSchema = z.enum([
  'draft',
  'active',
  'paused',
  'completed',
  'archived',
]);

export const createCreatorCampaignSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
  objective: z.string().max(120).optional(),
  status: creatorCampaignStatusSchema.optional(),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
  color: z.string().max(32).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const updateCreatorCampaignSchema =
  createCreatorCampaignSchema.partial();

export const creatorAutomationTriggerSchema = z.enum([
  'engagement_keyword',
  'engagement_comment',
  'post_published',
]);

export const creatorAutomationActionSchema = z.enum([
  'send_dm',
  'reply_comment',
  'notify_team',
]);

export const createCreatorAutomationSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
  triggerType: creatorAutomationTriggerSchema,
  actionType: creatorAutomationActionSchema,
  conditions: z.record(z.string(), z.unknown()).optional(),
  actionConfig: z.record(z.string(), z.unknown()).optional(),
  isActive: z.boolean().optional(),
});

export const updateCreatorAutomationSchema =
  createCreatorAutomationSchema.partial();

export type CreateCreatorCampaignInput = z.infer<
  typeof createCreatorCampaignSchema
>;
export type UpdateCreatorCampaignInput = z.infer<
  typeof updateCreatorCampaignSchema
>;
export type CreateCreatorAutomationInput = z.infer<
  typeof createCreatorAutomationSchema
>;
export type UpdateCreatorAutomationInput = z.infer<
  typeof updateCreatorAutomationSchema
>;

export const creatorMediaTemplateTypeSchema = z.enum([
  'quote_card',
  'carousel',
  'story',
  'post',
]);

export const listCreatorMediaAssetsSchema = paginationSchema.extend({
  search: z.string().max(255).optional(),
  mimeCategory: z.enum(['image', 'video', 'visual', 'audio']).default('visual'),
});

export const createCreatorMediaTemplateSchema = z.object({
  name: z.string().min(1).max(120),
  type: creatorMediaTemplateTypeSchema,
  platform: creatorSocialPlatformSchema.optional(),
  config: z.record(z.string(), z.unknown()).optional(),
  previewMediaAssetId: z.string().uuid().optional(),
});

export const updateCreatorMediaTemplateSchema =
  createCreatorMediaTemplateSchema.partial();

export type ListCreatorMediaAssetsInput = z.infer<
  typeof listCreatorMediaAssetsSchema
>;
export type CreateCreatorMediaTemplateInput = z.infer<
  typeof createCreatorMediaTemplateSchema
>;
export type UpdateCreatorMediaTemplateInput = z.infer<
  typeof updateCreatorMediaTemplateSchema
>;
