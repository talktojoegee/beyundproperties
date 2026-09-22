import { BadRequestException } from '@nestjs/common';
import type {
  ThumbnailAssetInput,
  ThumbnailBlockingIssue,
  ThumbnailDirectorRequest,
  ThumbnailSourceMode,
  ThumbnailStyle as DirectorStyle,
  ThumbnailTextMode,
} from '../contracts/dai-thumbnail-director.contract';
import { resolveStyleProfile } from '../config/thumbnail-styles.v13';
import {
  THUMBNAIL_ASPECT_RATIOS,
  THUMBNAIL_STYLES,
  THUMBNAIL_VARIATION_COUNTS,
  type ThumbnailInput,
  type ThumbnailStyle,
} from '../youtube-thumbnail.brain';

export function directorStyleFromUi(style: string): DirectorStyle {
  return resolveStyleProfile(style).directorKey;
}

/** @deprecated Prefer directorStyleFromUi — kept for callers that index by legacy keys. */
export const DIRECTOR_STYLE_FROM_UI: Record<string, DirectorStyle> = {
  'Bold & Viral': 'bold_viral',
  'Bold Viral': 'bold_viral',
  'Face Reaction': 'bold_viral',
  'Clean & Premium': 'clean_premium',
  'Clean Premium': 'clean_premium',
  'Business Authority': 'clean_premium',
  Cinematic: 'cinematic',
  'Luxury / Cinematic': 'cinematic',
  'Dramatic Story': 'cinematic',
  Educational: 'educational',
  'Educational Explainer': 'educational',
  'Product Focus': 'educational',
  'Comparison / Before-After': 'bold_viral',
};

export const UI_STYLE_FROM_DIRECTOR: Record<DirectorStyle, ThumbnailStyle> = {
  bold_viral: 'Bold Viral',
  clean_premium: 'Clean Premium',
  cinematic: 'Luxury / Cinematic',
  educational: 'Educational Explainer',
};

export const DEFAULT_RENDERER_CAPABILITIES = {
  rendererKey: 'dai-gpt-image-2',
  supportsTextToImage: true,
  supportsEdit: true,
  maxInputImages: 16,
  supportedAspectRatios: ['16:9', '9:16'] as const,
};

export const DEFAULT_COMPOSITOR_CAPABILITIES = {
  supportedFontKeys: ['arial', 'helvetica'],
  supportsStroke: true,
  supportsShadow: true,
  supportsHighlightWords: true,
  supportsGradientPanel: true,
  supportsLogoPlacement: true,
  supportsGraphicShapes: true,
  allowedGraphicShapes: ['none', 'accent-bar', 'soft-panel', 'circle', 'arrow'],
  maxTextLines: 2,
  maxLayers: 6,
};

export function sourceModeFromUi(
  mode: ThumbnailInput['mode'],
): ThumbnailSourceMode {
  return mode === 'image' ? 'start_with_image' : 'create_from_idea';
}

export function textModeFromUi(input: ThumbnailInput): ThumbnailTextMode {
  if (input.textMode) return input.textMode;
  if (!input.includeTextOverlay) return 'none';
  if (input.headline?.trim()) return 'custom';
  return 'ai_suggested';
}

export function assetsFromUi(
  input: ThumbnailInput,
): Array<ThumbnailAssetInput & { url?: string }> {
  if (input.assets?.length) {
    return input.assets.map((asset) => ({
      ...asset,
      url: asset.url,
    }));
  }

  const assets: Array<ThumbnailAssetInput & { url?: string }> = [];
  if (input.imageUrl?.trim()) {
    assets.push({
      assetId: 'main_visual',
      role: 'main_visual',
      mustAppear: true,
      url: input.imageUrl.trim(),
    });
  }
  if (input.referenceImageUrl?.trim()) {
    const role =
      input.referenceType === 'person' ||
      input.referenceType === 'product' ||
      input.referenceType === 'object'
        ? input.referenceType
        : 'object';
    assets.push({
      assetId: 'subject',
      role,
      mustAppear: true,
      mustPreserveIdentity: role === 'person' && input.preservePerson,
      mustPreserveGeometry: role === 'product',
      url: input.referenceImageUrl.trim(),
    });
  }
  if (input.logoUrl?.trim()) {
    assets.push({
      assetId: 'logo',
      role: 'logo',
      mustAppear: true,
      url: input.logoUrl.trim(),
    });
  }
  const referenceThumbnail =
    input.referenceThumbnailUrl ?? input.styleReferenceImageUrl;
  if (referenceThumbnail?.trim()) {
    assets.push({
      assetId: 'reference_thumbnail',
      role: 'reference_thumbnail',
      mustAppear: false,
      url: referenceThumbnail.trim(),
    });
  }
  return assets;
}

export function blockingIssuesForBrief(
  input: ThumbnailInput,
): ThumbnailBlockingIssue[] {
  const issues: ThumbnailBlockingIssue[] = [];
  if (!input.topic?.trim() || input.topic.trim().length < 3) {
    issues.push({
      code: 'MISSING_TOPIC',
      message: 'A topic of at least 3 characters is required.',
      field: 'topic',
    });
  }
  if (!THUMBNAIL_STYLES.includes(input.style)) {
    issues.push({
      code: 'UNSUPPORTED_STYLE',
      message: 'That output style is not supported.',
      field: 'style',
    });
  }
  if (!THUMBNAIL_ASPECT_RATIOS.includes(input.aspectRatio)) {
    issues.push({
      code: 'UNSUPPORTED_ASPECT_RATIO',
      message: 'Only 16:9 and 9:16 are supported.',
      field: 'aspectRatio',
    });
  }
  if (
    input.variations != null &&
    !THUMBNAIL_VARIATION_COUNTS.includes(input.variations)
  ) {
    issues.push({
      code: 'SCHEMA_INCOMPLETE',
      message: 'Variations must be 1, 2 or 4.',
      field: 'variations',
    });
  }
  if (input.mode === 'image' && !input.imageUrl?.trim()) {
    issues.push({
      code: 'MISSING_REQUIRED_ASSET',
      message: 'Start with an image requires a main visual.',
      field: 'imageUrl',
    });
  }
  const textMode = textModeFromUi(input);
  if (textMode === 'custom' && !input.headline?.trim()) {
    issues.push({
      code: 'CONFLICTING_TEXT_INSTRUCTIONS',
      message: 'Write-my-own text mode requires a headline.',
      field: 'headline',
    });
  }
  if (input.includeTextOverlay && textMode === 'none') {
    issues.push({
      code: 'CONFLICTING_TEXT_INSTRUCTIONS',
      message: 'Text overlay is enabled but text mode is none.',
      field: 'textMode',
    });
  }
  const assets = assetsFromUi(input);
  const mains = assets.filter((asset) => asset.role === 'main_visual');
  if (mains.length > 1) {
    issues.push({
      code: 'INVALID_REQUIRED_ASSET',
      message: 'Only one main visual can be supplied.',
      field: 'imageUrl',
    });
  }
  if (
    input.preservePerson &&
    input.mode === 'idea' &&
    !assets.some((asset) => asset.role === 'person')
  ) {
    issues.push({
      code: 'MISSING_REQUIRED_ASSET',
      message: 'Preserve Person requires a person image.',
      field: 'referenceImageUrl',
    });
  }
  return issues;
}

export function assertBriefReady(input: ThumbnailInput): void {
  const issues = blockingIssuesForBrief(input);
  if (issues.length) {
    throw new BadRequestException({
      errorCode:
        issues[0].code === 'MISSING_REQUIRED_ASSET' && input.mode === 'image'
          ? 'MISSING_MAIN_VISUAL'
          : 'INVALID_BRIEF',
      message: issues[0].message,
      recoverable: true,
      blockingIssues: issues,
    });
  }
}

export function buildDirectorRequest(params: {
  requestId: string;
  operationMode: ThumbnailDirectorRequest['operationMode'];
  input: ThumbnailInput;
  priorPlanId?: string | null;
}): ThumbnailDirectorRequest {
  const assets = assetsFromUi(params.input).map(
    ({ url: _url, ...asset }) => asset,
  );
  return {
    requestId: params.requestId,
    operationMode: params.operationMode,
    sourceMode: sourceModeFromUi(params.input.mode),
    topic: params.input.topic.trim(),
    videoTitle: params.input.videoTitle ?? null,
    audience: params.input.audience ?? null,
    outputStyle: directorStyleFromUi(params.input.style),
    emotion: params.input.emotion,
    aspectRatio: params.input.aspectRatio,
    textMode: textModeFromUi(params.input),
    selectedHeadline: params.input.headline?.trim() || null,
    variations: params.input.variations ?? 1,
    assets,
    brandVaultId: params.input.brandVaultId ?? null,
    priorPlanId: params.priorPlanId ?? null,
    compositorCapabilities: DEFAULT_COMPOSITOR_CAPABILITIES,
    rendererCapabilities: {
      ...DEFAULT_RENDERER_CAPABILITIES,
      supportedAspectRatios: [
        ...DEFAULT_RENDERER_CAPABILITIES.supportedAspectRatios,
      ],
    },
  };
}
