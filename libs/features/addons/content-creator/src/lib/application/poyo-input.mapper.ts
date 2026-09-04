import type { StudioFeatureName } from '@saas/validation';

export interface StudioGenerationContext {
  featureName: StudioFeatureName;
  providerModelId: string;
  input: Record<string, unknown>;
  sourceImageUrl?: string;
}

function stripEditSuffix(modelId: string): string {
  return modelId.endsWith('-edit') ? modelId.slice(0, -5) : modelId;
}

/** Models that take aspect_ratio instead of size. */
const ASPECT_RATIO_MODELS = new Set(['grok-imagine-image-2.0']);

/** Models that accept a resolution tier (1K / 2K / 4K). */
const RESOLUTION_MODELS = new Set([
  'seedream-5.0-pro',
  'seedream-5.0-lite',
  'qwen-image-3',
  'qwen-image-3-pro',
  'flux-2-pro',
  'flux-2-flex',
  'nano-banana-pro',
  'nano-banana-2',
  'nano-banana-2-new',
  'nano-banana-2-official',
  'gpt-image-2',
  'grok-imagine-image-2.0',
]);

/** Models that accept a quality enum (omit for strict schemas like Qwen). */
const QUALITY_MODELS = new Set(['gpt-image-2', 'grok-imagine-image-2.0']);

/** Models that accept strength for image edits. */
const STRENGTH_MODELS = new Set(['flux-dev', 'flux-schnell']);

function readString(
  input: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = input[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function mapImagePayload(
  context: StudioGenerationContext,
): Record<string, unknown> {
  const baseModelId = stripEditSuffix(context.providerModelId);
  const prompt = String(context.input['prompt'] ?? '').trim();
  const aspectRatio = readString(context.input, 'aspectRatio') ?? '1:1';
  const resolution = readString(context.input, 'resolution');
  const quality = readString(context.input, 'quality');
  const strength =
    typeof context.input['strength'] === 'number'
      ? context.input['strength']
      : undefined;

  const payload: Record<string, unknown> = { prompt };

  if (context.featureName === 'imageToImage' && context.sourceImageUrl) {
    payload.image_urls = [context.sourceImageUrl];
  }

  if (ASPECT_RATIO_MODELS.has(baseModelId)) {
    payload.aspect_ratio = aspectRatio;
  } else {
    payload.size = aspectRatio;
  }

  if (RESOLUTION_MODELS.has(baseModelId)) {
    payload.resolution = resolution ?? '1K';
  }

  if (QUALITY_MODELS.has(baseModelId)) {
    const requested =
      quality ?? (context.featureName === 'imageToImage' ? 'low' : 'medium');
    // Grok Imagine 2.0 only supports low | medium
    payload.quality =
      baseModelId === 'grok-imagine-image-2.0' && requested === 'high'
        ? 'medium'
        : requested;
  }

  if (strength != null && STRENGTH_MODELS.has(baseModelId)) {
    payload.strength = strength;
  }

  return payload;
}

export function mapStudioInputToPoyo(
  context: StudioGenerationContext,
): Record<string, unknown> {
  const prompt = String(context.input['prompt'] ?? '').trim();
  const aspectRatio = readString(context.input, 'aspectRatio');
  const durationSec =
    typeof context.input['durationSec'] === 'number'
      ? context.input['durationSec']
      : undefined;
  const lyrics =
    typeof context.input['lyrics'] === 'string'
      ? context.input['lyrics']
      : undefined;

  switch (context.featureName) {
    case 'textToImage':
    case 'imageToImage':
      return mapImagePayload(context);
    case 'textToVideo':
      return {
        prompt,
        ...(aspectRatio ? { aspect_ratio: aspectRatio } : {}),
        ...(durationSec != null ? { duration: durationSec } : {}),
      };
    case 'imageToVideo':
      return {
        prompt,
        ...(context.sourceImageUrl
          ? { image_urls: [context.sourceImageUrl] }
          : {}),
        resolution: '720p',
        ...(aspectRatio ? { aspect_ratio: aspectRatio } : {}),
        ...(durationSec != null ? { duration: durationSec } : {}),
      };
    case 'textToMusic': {
      const hasLyrics = Boolean(lyrics?.trim());
      const musicMode =
        readString(context.input, 'musicMode') === 'customLyrics' || hasLyrics
          ? 'customLyrics'
          : 'aiLyrics';
      const title = (
        readString(context.input, 'title') ??
        prompt.slice(0, 80) ??
        'Studio track'
      ).slice(0, 80);
      const style = (readString(context.input, 'style') ?? prompt).slice(
        0,
        1000,
      );
      const duration =
        typeof durationSec === 'number' && Number.isFinite(durationSec)
          ? Math.min(360, Math.max(10, Math.round(durationSec)))
          : undefined;

      // User-provided lyrics → custom mode (prompt field is the sung lyrics).
      if (musicMode === 'customLyrics') {
        return {
          custom_mode: true,
          mv: 'V5_5',
          prompt: (lyrics ?? '').trim().slice(0, 5000),
          style,
          title: title || 'Studio track',
          instrumental: false,
          ...(duration != null ? { duration } : {}),
        };
      }

      // AI lyrics from title/description → simple mode (PoYo writes the lyrics).
      // Do not send duration — PoYo rejects it unless custom_mode=true.
      return {
        prompt: prompt.slice(0, 3000),
        custom_mode: false,
        instrumental: false,
        mv: 'V5_5',
      };
    }
    default:
      return { prompt };
  }
}

export function domainForFeature(featureName: StudioFeatureName): string {
  switch (featureName) {
    case 'textToImage':
    case 'imageToImage':
      return 'Image';
    case 'textToVideo':
    case 'imageToVideo':
      return 'Video';
    case 'textToMusic':
      return 'Audio';
    default:
      return 'Image';
  }
}

export function mimePrefixForDomain(domain: string): string {
  switch (domain) {
    case 'Video':
      return 'video/';
    case 'Audio':
      return 'audio/';
    case 'Image':
    default:
      return 'image/';
  }
}

export function pickPrimaryOutputFile(
  files:
    | Array<{ file_url?: string; audio_url?: string; file_type?: string }>
    | undefined,
  domain: string,
) {
  if (!files?.length) {
    return null;
  }

  const normalized = files.map((file) => ({
    ...file,
    file_url: file.file_url ?? file.audio_url,
  }));

  const preferredType =
    domain === 'Video' ? 'video' : domain === 'Audio' ? 'audio' : 'image';

  return (
    normalized.find(
      (file) => file.file_type === preferredType && file.file_url,
    ) ??
    normalized.find((file) => file.file_url) ??
    null
  );
}
