import { z } from 'zod';
import { featureDomainEnum } from './model-registry.schemas';
import { paginationSchema } from './property.schemas';

export const studioFeatureNameEnum = z.enum([
  'textToImage',
  'imageToImage',
  'youtubeThumbnail',
  'textToVideo',
  'imageToVideo',
  'textToMusic',
  'generateLyrics',
  'generatePersona',
  'createMusicVideo',
  'generateMusicCover',
]);

export const studioGenerationStatusEnum = z.enum([
  'pending',
  'submitted',
  'processing',
  'completed',
  'failed',
  'cancelled',
]);

const studioBaseInputSchema = z.object({
  prompt: z.string().min(1).max(8000),
  aspectRatio: z.string().max(16).optional(),
  resolutionId: z.string().uuid().optional(),
});

const studioImageToInputSchema = studioBaseInputSchema
  .extend({
    sourceMediaAssetId: z.string().uuid().optional(),
    sourcePostId: z.string().uuid().optional(),
    strength: z.coerce.number().min(0).max(1).optional(),
  })
  .refine((data) => Boolean(data.sourceMediaAssetId || data.sourcePostId), {
    message: 'sourcePostId or sourceMediaAssetId is required',
    path: ['sourcePostId'],
  });

const studioVideoInputSchema = studioBaseInputSchema.extend({
  durationSec: z.coerce.number().int().min(1).max(600).optional(),
});

const studioImageToVideoInputSchema = studioImageToInputSchema.extend({
  durationSec: z.coerce.number().int().min(1).max(600).optional(),
});

const weightSchema = z.coerce.number().min(0).max(1).optional();

const studioMusicInputSchema = z
  .object({
    /** Song idea / style description. Always required (style in custom mode). */
    prompt: z.string().min(1).max(8000),
    /** Optional display title (custom mode). */
    title: z.string().max(80).optional(),
    /** Optional style override; defaults to prompt. */
    style: z.string().max(1000).optional(),
    /** User-provided lyrics (required when musicMode is customLyrics). */
    lyrics: z.string().max(16000).optional(),
    /**
     * aiLyrics — AI writes lyrics from the prompt (simple mode).
     * customLyrics — user supplies lyrics (custom mode, vocal).
     * instrumental — custom mode without vocals.
     */
    musicMode: z.enum(['aiLyrics', 'customLyrics', 'instrumental']).optional(),
    durationSec: z.coerce.number().int().min(10).max(360).optional(),
    /** Model version (mv). Defaults to V5_5. */
    musicVersion: z
      .enum(['V4', 'V4_5', 'V4_5ALL', 'V4_5PLUS', 'V5', 'V5_5'])
      .optional(),
    negativeTags: z.string().max(500).optional(),
    vocalGender: z.enum(['m', 'f']).optional(),
    styleWeight: weightSchema,
    weirdnessConstraint: weightSchema,
    audioWeight: weightSchema,
    personaId: z.string().max(255).optional(),
    personaModel: z.enum(['style_persona', 'voice_persona']).optional(),
  })
  .superRefine((data, ctx) => {
    const mode =
      data.musicMode ?? (data.lyrics?.trim() ? 'customLyrics' : 'aiLyrics');
    if (mode === 'customLyrics' && !data.lyrics?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Lyrics are required when using your own lyrics.',
        path: ['lyrics'],
      });
    }
    if (
      (mode === 'customLyrics' || mode === 'instrumental') &&
      !(data.title?.trim() || data.prompt?.trim())
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A track title is required in custom mode.',
        path: ['title'],
      });
    }
    if (data.personaModel && !data.personaId?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'personaId is required when personaModel is set.',
        path: ['personaId'],
      });
    }
  });

const studioLyricsInputSchema = z.object({
  prompt: z.string().min(1).max(1500),
});

const studioPersonaInputSchema = z.object({
  /** Theme / description of the persona characteristics. */
  prompt: z.string().min(1).max(2000),
  name: z.string().min(1).max(120),
  description: z.string().min(1).max(2000),
  style: z.string().max(500).optional(),
  sourceJobId: z.string().uuid().optional(),
  sourcePostId: z.string().uuid().optional(),
  externalTaskId: z.string().max(255).optional(),
  audioId: z.string().max(255).optional(),
  vocalStart: z.coerce.number().min(0).optional(),
  vocalEnd: z.coerce.number().min(0).optional(),
});

const studioMusicVideoInputSchema = z.object({
  prompt: z.string().max(500).optional().default('Music video'),
  sourceJobId: z.string().uuid().optional(),
  sourcePostId: z.string().uuid().optional(),
  externalTaskId: z.string().max(255).optional(),
  audioId: z.string().max(255).optional(),
  author: z.string().max(50).optional(),
  domainName: z.string().max(50).optional(),
});

const studioMusicCoverInputSchema = z.object({
  prompt: z.string().max(500).optional().default('Music cover'),
  sourceJobId: z.string().uuid().optional(),
  sourcePostId: z.string().uuid().optional(),
  externalTaskId: z.string().max(255).optional(),
});

function studioInputSchemaForFeature(featureName: StudioFeatureName) {
  switch (featureName) {
    case 'imageToImage':
      return studioImageToInputSchema;
    case 'imageToVideo':
      return studioImageToVideoInputSchema;
    case 'textToVideo':
      return studioVideoInputSchema;
    case 'textToMusic':
      return studioMusicInputSchema;
    case 'generateLyrics':
      return studioLyricsInputSchema;
    case 'generatePersona':
      return studioPersonaInputSchema;
    case 'createMusicVideo':
      return studioMusicVideoInputSchema;
    case 'generateMusicCover':
      return studioMusicCoverInputSchema;
    default:
      return studioBaseInputSchema;
  }
}

/** Prefer specific schemas first so source fields are not stripped by the base schema. */
export const studioGenerationInputSchema = z.union([
  studioImageToVideoInputSchema,
  studioImageToInputSchema,
  studioMusicInputSchema,
  studioLyricsInputSchema,
  studioPersonaInputSchema,
  studioMusicVideoInputSchema,
  studioMusicCoverInputSchema,
  studioVideoInputSchema,
  studioBaseInputSchema,
]);

export const listStudioModelsSchema = z.object({
  domain: featureDomainEnum.optional(),
  featureName: studioFeatureNameEnum.optional(),
});

export const submitStudioGenerationSchema = z
  .object({
    registryEntryId: z.string().uuid(),
    featureName: studioFeatureNameEnum,
    input: z.unknown(),
    saveToPostId: z.string().uuid().optional(),
  })
  .superRefine((data, ctx) => {
    const result = studioInputSchemaForFeature(data.featureName).safeParse(
      data.input,
    );
    if (!result.success) {
      for (const issue of result.error.issues) {
        ctx.addIssue({
          ...issue,
          path: ['input', ...issue.path],
        });
      }
    }
  })
  .transform((data) => ({
    registryEntryId: data.registryEntryId,
    featureName: data.featureName,
    input: studioInputSchemaForFeature(data.featureName).parse(data.input),
    saveToPostId: data.saveToPostId,
  }));

export const listStudioJobsSchema = paginationSchema.extend({
  domain: featureDomainEnum.optional(),
  featureName: studioFeatureNameEnum.optional(),
  status: studioGenerationStatusEnum.optional(),
});

const yyyyMmDd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

/** Platform-admin cross-tenant generation job monitor */
export const listPlatformGenerationJobsSchema = paginationSchema.extend({
  domain: featureDomainEnum.optional(),
  featureName: studioFeatureNameEnum.optional(),
  status: studioGenerationStatusEnum.optional(),
  tenantId: z.string().uuid().optional(),
  providerName: z.string().max(64).optional(),
  search: z.string().max(200).optional(),
  dateFrom: yyyyMmDd.optional(),
  dateTo: yyyyMmDd.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const platformGenerationJobStatsSchema = z.object({
  domain: featureDomainEnum.optional(),
  tenantId: z.string().uuid().optional(),
  dateFrom: yyyyMmDd.optional(),
  dateTo: yyyyMmDd.optional(),
});

export const attachStudioJobToPostSchema = z.object({
  postId: z.string().uuid(),
  platforms: z.array(z.string().min(1)).optional(),
});

export const enhanceStudioPromptSchema = z.object({
  prompt: z.string().min(1).max(8000),
  featureName: studioFeatureNameEnum,
  domain: featureDomainEnum.optional(),
  aspectRatio: z.string().max(16).optional(),
  modelDisplayName: z.string().max(255).optional(),
  /** When 'lyrics', enhance/write lyrics instead of a style prompt. */
  target: z.enum(['prompt', 'lyrics']).optional(),
});

export type StudioFeatureName = z.infer<typeof studioFeatureNameEnum>;
export type SubmitStudioGenerationInput = z.infer<
  typeof submitStudioGenerationSchema
>;
export type ListStudioJobsInput = z.infer<typeof listStudioJobsSchema>;
export type ListStudioModelsInput = z.infer<typeof listStudioModelsSchema>;
export type ListPlatformGenerationJobsInput = z.infer<
  typeof listPlatformGenerationJobsSchema
>;
export type PlatformGenerationJobStatsInput = z.infer<
  typeof platformGenerationJobStatsSchema
>;
export type AttachStudioJobToPostInput = z.infer<
  typeof attachStudioJobToPostSchema
>;
export type EnhanceStudioPromptInput = z.infer<
  typeof enhanceStudioPromptSchema
>;
