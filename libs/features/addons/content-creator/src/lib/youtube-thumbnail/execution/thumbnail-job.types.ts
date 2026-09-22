import { createHash, randomUUID } from 'node:crypto';
import type {
  ThumbnailBrandSnapshot,
  ThumbnailCorrectionPolicy,
  ThumbnailCreditState,
  ThumbnailDirectorResponse,
  ThumbnailJobStatus,
  ThumbnailPlanResponse,
  ThumbnailQualityGateResult,
  ThumbnailReferenceAnalysis,
  ThumbnailVariationExecution,
  ThumbnailVariationPlan,
  ThumbnailVariationStatus,
} from '../contracts/dai-thumbnail-director.contract';
import type { ThumbnailInput } from '../youtube-thumbnail.brain';

export const THUMBNAIL_SCHEMA_VERSION = '2.2';
export const DEFAULT_CORRECTION_POLICY: ThumbnailCorrectionPolicy = {
  maxArtworkRegenerations: 1,
  maxCompositorRecompositions: 1,
  secondArtworkRegenerationRequiresCreatorApproval: true,
  preserveCreditsOnProviderFailure: true,
  allowPartialSuccess: true,
};

export type StoredThumbnailPlan = {
  kind: 'youtube-thumbnail-plan';
  schemaVersion: '2.2';
  input: ThumbnailInput;
  director: ThumbnailDirectorResponse;
  referenceAnalyses: ThumbnailReferenceAnalysis[];
  brandSnapshot: ThumbnailBrandSnapshot;
  quote?: {
    quoteId: string;
    credits: number;
    expiresAt: string;
    variationCount: number;
  };
  confirmation?: {
    token: string;
    planVersion: string;
    fingerprint: string;
  };
};

export type StoredThumbnailVariation = ThumbnailVariationExecution & {
  requestId: string | null;
  endpoint: string | null;
  imagePrompt: string;
  imageRoute: ThumbnailVariationPlan['imageRoute'];
  compositorPlan: ThumbnailVariationPlan['compositorPlan'];
  rawArtworkAssetId?: string | null;
  finalCompositedAssetId?: string | null;
  stagingTrace?: Record<string, unknown> | null;
  mobileReadability?: {
    status: 'strong' | 'good' | 'needs_improvement';
    summary: string;
    previewWidth: number;
    previewUrl?: string | null;
  } | null;
  visibleTextVerification?: Record<string, unknown> | null;
  feedPreview?: {
    modes: Array<'original' | 'youtube_mobile' | 'youtube_desktop'>;
    width: number;
    height: number;
    aspectRatio: '16:9' | '9:16';
  } | null;
  designRecipe?: Record<string, unknown> | null;
  renderingPath?:
    | 'integrated_model'
    | 'exact_text_fallback'
    | 'legacy_compositor'
    | null;
  /** Creator library post created for this variation; also guards against double-saves. */
  libraryPostId?: string | null;
};

export type StoredThumbnailJob = {
  kind: 'youtube-thumbnail';
  schemaVersion: '2.2' | '1.3';
  requestKey: string;
  fingerprint: string;
  chargeGenerationId: string;
  planId: string;
  confirmationToken: string;
  creditState: ThumbnailCreditState;
  parentStatus: ThumbnailJobStatus;
  input: ThumbnailInput;
  director: ThumbnailPlanResponse | ThumbnailDirectorResponse;
  brandSnapshot: ThumbnailBrandSnapshot;
  correctionPolicy: ThumbnailCorrectionPolicy;
  variations: StoredThumbnailVariation[];
  progress?: {
    stage:
      | 'planning'
      | 'generating'
      | 'reviewing'
      | 'refining'
      | 'completed'
      | 'failed';
    message: string;
    progressPercent: number;
    currentVariation?: number;
    totalVariations?: number;
    updatedAt: string;
  } | null;
  resolvedModelTier?: 'standard' | 'pro' | null;
  systemVersion?: string;
  promptVersion?: string;
  styleProfileVersion?: string;
};

export function fingerprintConfirmation(params: {
  confirmationToken: string;
  planVersion: string;
  variations: number;
}): string {
  return createHash('sha256')
    .update(
      `${params.confirmationToken}:${params.planVersion}:${params.variations}`,
    )
    .digest('hex');
}

export function newIds() {
  return {
    planId: randomUUID(),
    quoteId: randomUUID(),
    confirmationToken: randomUUID(),
    requestKey: randomUUID(),
    planVersion: `v2.2-${Date.now()}`,
  };
}

export function parentStatusFromVariations(
  variations: Array<{ status: ThumbnailVariationStatus }>,
): ThumbnailJobStatus {
  if (!variations.length) return 'FAILED';
  if (variations.every((item) => item.status === 'READY')) return 'READY';
  if (variations.every((item) => item.status === 'FAILED')) return 'FAILED';
  if (variations.some((item) => item.status === 'NEEDS_ATTENTION'))
    return 'NEEDS_ATTENTION';
  if (
    variations.some((item) => item.status === 'READY') &&
    variations.some((item) =>
      [
        'FAILED',
        'RECOMPOSE_REQUIRED',
        'REGENERATE_REQUIRED',
        'NEEDS_ATTENTION',
      ].includes(item.status),
    )
  ) {
    return 'PARTIAL_SUCCESS';
  }
  if (
    variations.some((item) =>
      ['SUBMITTED', 'RENDERING', 'COMPOSITING', 'EVALUATING'].includes(
        item.status,
      ),
    )
  ) {
    return 'PROCESSING';
  }
  if (
    variations.some((item) =>
      ['RECOMPOSE_REQUIRED', 'REGENERATE_REQUIRED'].includes(item.status),
    )
  ) {
    return 'NEEDS_ATTENTION';
  }
  return 'QUEUED';
}

export function publicStatusFromParent(
  status: ThumbnailJobStatus,
): 'queued' | 'processing' | 'completed' | 'failed' {
  if (status === 'READY' || status === 'PARTIAL_SUCCESS') return 'completed';
  if (status === 'FAILED') return 'failed';
  if (
    status === 'QUEUED' ||
    status === 'AWAITING_CONFIRMATION' ||
    status === 'PREFLIGHT'
  ) {
    return 'queued';
  }
  return 'processing';
}

export function toPublicVariation(variation: StoredThumbnailVariation) {
  const stagingEnabled =
    process.env.THUMBNAIL_STAGING_TRACE === '1' ||
    process.env.NODE_ENV !== 'production';
  return {
    variationId: variation.variationId,
    status: variation.status,
    artworkRegenerationCount: variation.artworkRegenerationCount,
    compositorRecompositionCount: variation.compositorRecompositionCount,
    outputAssetId: variation.outputAssetId,
    qualityGate: variation.qualityGate as ThumbnailQualityGateResult | null,
    errorCode: variation.errorCode,
    publicMessage: variation.publicMessage,
    mobileReadability: variation.mobileReadability ?? null,
    feedPreview: variation.feedPreview ?? null,
    renderingPath: variation.renderingPath ?? null,
    ...(stagingEnabled
      ? {
          rawArtworkAssetId: variation.rawArtworkAssetId ?? null,
          finalCompositedAssetId: variation.finalCompositedAssetId ?? null,
          stagingTrace: variation.stagingTrace ?? null,
          visibleTextVerification: variation.visibleTextVerification ?? null,
          designRecipe: variation.designRecipe ?? null,
        }
      : {}),
  };
}
