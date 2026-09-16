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

function readNumber(
  input: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = input[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function clampWeight(value: number | undefined): number | undefined {
  if (value == null) return undefined;
  return Math.min(1, Math.max(0, Math.round(value * 100) / 100));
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

function mapTextToMusicPayload(
  context: StudioGenerationContext,
): Record<string, unknown> {
  const prompt = String(context.input['prompt'] ?? '').trim();
  const lyrics = readString(context.input, 'lyrics');
  const hasLyrics = Boolean(lyrics);
  const musicModeRaw = readString(context.input, 'musicMode');
  const musicMode =
    musicModeRaw === 'instrumental'
      ? 'instrumental'
      : musicModeRaw === 'customLyrics' || hasLyrics
        ? 'customLyrics'
        : 'aiLyrics';
  const title = (
    readString(context.input, 'title') ??
    prompt.slice(0, 80) ??
    'Studio track'
  ).slice(0, 80);
  const style = (readString(context.input, 'style') ?? prompt).slice(0, 1000);
  const mv = readString(context.input, 'musicVersion') ?? 'V5_5';
  const durationSec = readNumber(context.input, 'durationSec');
  const duration =
    typeof durationSec === 'number'
      ? Math.min(360, Math.max(10, Math.round(durationSec)))
      : undefined;
  const negativeTags = readString(context.input, 'negativeTags');
  const vocalGender = readString(context.input, 'vocalGender');
  const styleWeight = clampWeight(readNumber(context.input, 'styleWeight'));
  const weirdnessConstraint = clampWeight(
    readNumber(context.input, 'weirdnessConstraint'),
  );
  const audioWeight = clampWeight(readNumber(context.input, 'audioWeight'));
  const personaId = readString(context.input, 'personaId');
  const personaModel = readString(context.input, 'personaModel');

  const customExtras: Record<string, unknown> = {
    ...(negativeTags ? { negative_tags: negativeTags } : {}),
    ...(styleWeight != null ? { style_weight: styleWeight } : {}),
    ...(weirdnessConstraint != null
      ? { weirdness_constraint: weirdnessConstraint }
      : {}),
    ...(audioWeight != null ? { audio_weight: audioWeight } : {}),
    ...(personaId ? { persona_id: personaId } : {}),
    ...(personaId && personaModel ? { persona_model: personaModel } : {}),
    ...(duration != null && mv === 'V5_5' ? { duration } : {}),
  };

  if (musicMode === 'instrumental') {
    return {
      custom_mode: true,
      instrumental: true,
      mv,
      style,
      title: title || 'Studio instrumental',
      ...customExtras,
    };
  }

  if (musicMode === 'customLyrics') {
    return {
      custom_mode: true,
      instrumental: false,
      mv,
      prompt: (lyrics ?? '').trim().slice(0, 5000),
      style,
      title: title || 'Studio track',
      ...(vocalGender === 'm' || vocalGender === 'f'
        ? { vocal_gender: vocalGender }
        : {}),
      ...customExtras,
    };
  }

  // Simple mode — AI writes lyrics from the prompt.
  return {
    prompt: prompt.slice(0, 3000),
    custom_mode: false,
    instrumental: false,
    mv,
  };
}

export function mapStudioInputToPoyo(
  context: StudioGenerationContext,
): Record<string, unknown> {
  const prompt = String(context.input['prompt'] ?? '').trim();
  const aspectRatio = readString(context.input, 'aspectRatio');
  const durationSec = readNumber(context.input, 'durationSec');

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
    case 'textToMusic':
      return mapTextToMusicPayload(context);
    case 'generateLyrics':
      return {
        prompt: prompt.slice(0, 1500),
      };
    case 'generatePersona': {
      const taskId = readString(context.input, 'externalTaskId');
      const audioId = readString(context.input, 'audioId');
      const name = readString(context.input, 'name') ?? 'Studio persona';
      const description =
        readString(context.input, 'description') ?? prompt.slice(0, 500);
      const style = readString(context.input, 'style');
      const vocalStart = readNumber(context.input, 'vocalStart');
      const vocalEnd = readNumber(context.input, 'vocalEnd');
      return {
        task_id: taskId,
        audio_id: audioId,
        name,
        description,
        ...(style ? { style } : {}),
        ...(vocalStart != null && vocalEnd != null
          ? { vocal_start: vocalStart, vocal_end: vocalEnd }
          : {}),
      };
    }
    case 'createMusicVideo': {
      const taskId = readString(context.input, 'externalTaskId');
      const audioId = readString(context.input, 'audioId');
      const author = readString(context.input, 'author');
      const domainName = readString(context.input, 'domainName');
      return {
        task_id: taskId,
        audio_id: audioId,
        ...(author ? { author } : {}),
        ...(domainName ? { domain_name: domainName } : {}),
      };
    }
    case 'generateMusicCover': {
      const taskId = readString(context.input, 'externalTaskId');
      return {
        task_id: taskId,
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
    case 'generateLyrics':
    case 'generatePersona':
    case 'createMusicVideo':
    case 'generateMusicCover':
      return 'Audio';
    default:
      return 'Image';
  }
}

/** Content type for the library post created from a completed job. */
export function libraryContentTypeForFeature(
  featureName: StudioFeatureName,
): 'post' | 'image' | 'video' | 'audio' {
  switch (featureName) {
    case 'textToImage':
    case 'imageToImage':
      return 'image';
    case 'textToVideo':
    case 'imageToVideo':
      return 'video';
    case 'textToMusic':
    case 'generateMusicCover':
    case 'createMusicVideo':
      // Music-studio outputs live in the Audio library (mime drives preview).
      return 'audio';
    case 'generateLyrics':
    case 'generatePersona':
      return 'post';
    default:
      return 'image';
  }
}

export function usesMusicStatusEndpoint(
  featureName: StudioFeatureName,
): boolean {
  return (
    featureName === 'textToMusic' ||
    featureName === 'generateLyrics' ||
    featureName === 'generatePersona' ||
    featureName === 'createMusicVideo' ||
    featureName === 'generateMusicCover'
  );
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
    | Array<{
        file_url?: string;
        audio_url?: string;
        video_url?: string;
        file_type?: string;
        text?: string;
        persona_id?: string;
        audio_id?: string;
      }>
    | undefined,
  domain: string,
  featureName?: StudioFeatureName,
) {
  if (!files?.length) {
    return null;
  }

  const normalized = files.map((file) => ({
    ...file,
    file_url:
      file.file_url ??
      file.audio_url ??
      file.video_url ??
      (file as { image_url?: string }).image_url,
  }));

  if (featureName === 'createMusicVideo') {
    return (
      normalized.find(
        (file) =>
          (file.file_type === 'video' || Boolean(file.video_url)) &&
          file.file_url,
      ) ??
      normalized.find((file) => file.file_url) ??
      null
    );
  }

  // Cover art is an image result from the music series API.
  if (featureName === 'generateMusicCover') {
    return (
      normalized.find(
        (file) =>
          (file.file_type === 'image' ||
            Boolean((file as { image_url?: string }).image_url)) &&
          file.file_url,
      ) ??
      normalized.find((file) => file.file_url) ??
      null
    );
  }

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

export function extractTextFromPoyoFiles(
  files:
    | Array<{ text?: string; lyrics?: string; content?: string }>
    | undefined,
): string | null {
  if (!files?.length) return null;
  for (const file of files) {
    const text =
      (typeof file.text === 'string' && file.text.trim()) ||
      (typeof file.lyrics === 'string' && file.lyrics.trim()) ||
      (typeof file.content === 'string' && file.content.trim()) ||
      null;
    if (text) return text;
  }
  return null;
}

export function extractPersonaIdFromPoyoFiles(
  files: Array<{ persona_id?: string }> | undefined,
  rawData?: Record<string, unknown>,
): string | null {
  if (files?.length) {
    for (const file of files) {
      if (typeof file.persona_id === 'string' && file.persona_id.trim()) {
        return file.persona_id.trim();
      }
    }
  }
  if (rawData) {
    const direct = rawData['persona_id'];
    if (typeof direct === 'string' && direct.trim()) {
      return direct.trim();
    }
  }
  return null;
}

export function extractAudioIdFromPoyoFiles(
  files: Array<{ audio_id?: string; id?: string }> | undefined,
): string | null {
  if (!files?.length) return null;
  for (const file of files) {
    if (typeof file.audio_id === 'string' && file.audio_id.trim()) {
      return file.audio_id.trim();
    }
    if (typeof file.id === 'string' && file.id.trim()) {
      return file.id.trim();
    }
  }
  return null;
}
