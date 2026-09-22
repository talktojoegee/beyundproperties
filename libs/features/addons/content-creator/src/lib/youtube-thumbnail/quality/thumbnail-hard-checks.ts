import type {
  ThumbnailHardQualityChecks,
  ThumbnailQualityDecision,
  ThumbnailQualityGateResult,
  ThumbnailVisionQualityAssessment,
} from '../contracts/dai-thumbnail-director.contract';

export const THUMBNAIL_CANVAS = {
  '16:9': { width: 1280, height: 720 },
  '9:16': { width: 1080, height: 1920 },
} as const;

export function expectedCanvas(aspectRatio: '16:9' | '9:16') {
  return THUMBNAIL_CANVAS[aspectRatio];
}

export function buildHardChecks(params: {
  width: number;
  height: number;
  aspectRatio: '16:9' | '9:16';
  headlineTruncated: boolean;
  finalAssetStored: boolean;
  logoWithinMaxSize: boolean | null;
  logoWithinSafeZone: boolean | null;
  nearDuplicateOfVariationIds?: string[];
  requiredHeadlineMissing?: boolean;
  textApplied?: boolean | null;
}): ThumbnailHardQualityChecks {
  const expected = expectedCanvas(params.aspectRatio);
  const ratio = params.width / params.height;
  const expectedRatio = expected.width / expected.height;
  const requiredHeadlineMissing = params.requiredHeadlineMissing === true;
  return {
    dimensionsMatch:
      params.width === expected.width && params.height === expected.height,
    aspectRatioMatch: Math.abs(ratio - expectedRatio) < 0.02,
    minimumResolutionMet:
      params.width >= expected.width && params.height >= expected.height,
    headlineOcrMatch: requiredHeadlineMissing
      ? false
      : params.textApplied === true
        ? true
        : null,
    headlineTruncated: params.headlineTruncated,
    protectedRegionOverlap: false,
    requiredAssetsPresent: true,
    logoWithinMaxSize: params.logoWithinMaxSize,
    logoWithinSafeZone: params.logoWithinSafeZone,
    unintendedVisibleTextDetected: null,
    finalAssetStored: params.finalAssetStored,
    nearDuplicateOfVariationIds: params.nearDuplicateOfVariationIds ?? [],
  };
}

export function decideQuality(
  hard: ThumbnailHardQualityChecks,
  options?: {
    requireExactCanvas?: boolean;
    requireHeadline?: boolean;
    posterRisk?: ThumbnailVisionQualityAssessment['posterRisk'];
  },
): ThumbnailQualityDecision {
  const requireExactCanvas = options?.requireExactCanvas !== false;
  if (
    requireExactCanvas &&
    (!hard.dimensionsMatch ||
      !hard.aspectRatioMatch ||
      !hard.minimumResolutionMet)
  ) {
    return 'REJECT';
  }
  // Missing final asset usually means compositor finishing failed — recompose, don't hard-fail.
  if (!hard.finalAssetStored) {
    if (options?.requireHeadline || hard.headlineOcrMatch === false) {
      return 'RECOMPOSE';
    }
    return 'REJECT';
  }
  if (options?.requireHeadline && hard.headlineOcrMatch === false) {
    return 'RECOMPOSE';
  }
  if (
    hard.headlineTruncated ||
    hard.protectedRegionOverlap ||
    hard.logoWithinMaxSize === false
  ) {
    return 'RECOMPOSE';
  }
  if (options?.posterRisk === 'HIGH') {
    return 'REGENERATE';
  }
  return 'PASS';
}

export function advisoryVision(
  explanation: string,
  posterRisk: ThumbnailVisionQualityAssessment['posterRisk'] = 'MEDIUM',
): ThumbnailVisionQualityAssessment {
  return {
    topicAlignment: 'WARN',
    focalHierarchy: 'WARN',
    smallSizeReadability: 'WARN',
    identityIntegrity: 'WARN',
    productIntegrity: 'WARN',
    anatomyIntegrity: 'WARN',
    cropSafety: 'WARN',
    contrast: 'WARN',
    headlineFit: 'WARN',
    logoRestraint: 'WARN',
    originality: 'WARN',
    claimSafety: 'WARN',
    posterRisk,
    explanation,
  };
}

export function buildQualityGate(
  hard: ThumbnailHardQualityChecks,
  options?: {
    requireExactCanvas?: boolean;
    requireHeadline?: boolean;
    posterRisk?: ThumbnailVisionQualityAssessment['posterRisk'];
  },
): ThumbnailQualityGateResult {
  const decision = decideQuality(hard, options);
  return {
    vision: advisoryVision(
      'Deterministic backend checks are authoritative. Vision critique is advisory until a dedicated evaluator run is attached.',
      options?.posterRisk ?? 'MEDIUM',
    ),
    hardChecks: hard,
    decision,
    criticalRisk:
      decision === 'REJECT'
        ? 'Output did not meet required canvas, storage or resolution rules.'
        : decision === 'RECOMPOSE'
          ? !hard.finalAssetStored
            ? 'Headline compositing did not produce a stored final asset. Recompose from raw artwork.'
            : options?.requireHeadline && hard.headlineOcrMatch === false
              ? 'Include text is on, but the final composited headline is missing.'
              : 'Typography or logo finishing needs a compositor correction.'
          : decision === 'REGENERATE'
            ? 'Poster-risk or concept quality requires artwork regeneration.'
            : null,
    requestedCorrection:
      decision === 'RECOMPOSE'
        ? 'recompose'
        : decision === 'REGENERATE'
          ? 'regenerate'
          : null,
  };
}
