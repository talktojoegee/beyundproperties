import {
  THUMBNAIL_ASPECT_RATIOS,
  THUMBNAIL_EMOTIONS,
  THUMBNAIL_HEADLINE_MODES,
  THUMBNAIL_MODES,
  THUMBNAIL_MODEL_TIERS,
  THUMBNAIL_REFERENCE_MATCH_MODES,
  THUMBNAIL_REFERENCE_TYPES,
  THUMBNAIL_STYLES,
  THUMBNAIL_TEXT_RENDERINGS,
  THUMBNAIL_VARIATION_COUNTS,
  type ThumbnailAspectRatio,
  type ThumbnailEmotion,
  type ThumbnailHeadlineMode,
  type ThumbnailMode,
  type ThumbnailModelTier,
  type ThumbnailReferenceMatchMode,
  type ThumbnailReferenceType,
  type ThumbnailStyle,
  type ThumbnailTextRendering,
  type ThumbnailVariationCount,
} from './youtube-thumbnail.brain';

/**
 * Plain DTO shapes for youtube-thumbnail.
 * Host uses Zod elsewhere; portable class-validator/swagger deps are not in this monorepo.
 * Service-layer validation (brief-validator) remains authoritative.
 */
export class SuggestThumbnailHeadlinesDto {
  topic!: string;
  style?: ThumbnailStyle;
  emotion?: ThumbnailEmotion;
  videoTitle?: string;
  intent?: 'suggest' | 'refine';
  existingHeadline?: string;
  /** Legacy alias accepted by portable clients */
  title?: string;
}

export class CreateYoutubeThumbnailDto {
  mode!: ThumbnailMode;
  imageUrl?: string;
  referenceImageUrl?: string;
  referenceType?: ThumbnailReferenceType;
  styleReferenceImageUrl?: string;
  topic!: string;
  emotion!: ThumbnailEmotion;
  style!: ThumbnailStyle;
  aspectRatio!: ThumbnailAspectRatio;
  variations?: ThumbnailVariationCount;
  includeTextOverlay!: boolean;
  headline?: string;
  headlineMode?: ThumbnailHeadlineMode;
  modelTier?: ThumbnailModelTier;
  videoTitle?: string;
  audience?: string;
  userNotes?: string;
  logoUrl?: string;
  referenceThumbnailUrl?: string;
  youtubeReferenceUrl?: string;
  referenceMatchMode?: ThumbnailReferenceMatchMode;
  textMode?: 'ai_suggested' | 'custom' | 'none';
  requestKey?: string;
  brandVaultId?: string;
  textRendering?: ThumbnailTextRendering;
  preservePerson!: boolean;
  showCreatorName?: boolean;
  creatorName?: string;
  creatorPrefix?: 'by' | 'with' | '';
  showCreatorRole?: boolean;
  creatorRole?: string;
  showSubheadline?: boolean;
  subheadline?: string;
  showBadge?: boolean;
  badgeText?: string;
}

export class YoutubeThumbnailQuoteDto {
  planId!: string;
  variations?: ThumbnailVariationCount;
}

export class YoutubeThumbnailConfirmDto {
  planId!: string;
  quoteId!: string;
}

export class YoutubeThumbnailGenerateDto {
  confirmationToken!: string;
  requestKey?: string;
  planId?: string;
}

export class YoutubeThumbnailReviseDto {
  variationId!: string;
  revisionType!: 'recompose' | 'regenerate' | 'creator_revision';
}

export class YoutubeThumbnailUpscaleDto {
  variationId!: string;
  scale?: 1.5 | 2 | 3;
}

export class YoutubeThumbnailSubmitResponseDto {
  jobId!: string;
  status!: 'queued';
  creditEstimate!: number;
}

export class YoutubeThumbnailStatusResponseDto {
  jobId!: string;
  status!: 'queued' | 'processing' | 'completed' | 'failed';
  outputUrls!: string[];
  error?: string;
}

/** Re-export enums used by OpenAPI-style docs / clients */
export {
  THUMBNAIL_ASPECT_RATIOS,
  THUMBNAIL_EMOTIONS,
  THUMBNAIL_HEADLINE_MODES,
  THUMBNAIL_MODES,
  THUMBNAIL_MODEL_TIERS,
  THUMBNAIL_REFERENCE_MATCH_MODES,
  THUMBNAIL_REFERENCE_TYPES,
  THUMBNAIL_STYLES,
  THUMBNAIL_TEXT_RENDERINGS,
  THUMBNAIL_VARIATION_COUNTS,
};
