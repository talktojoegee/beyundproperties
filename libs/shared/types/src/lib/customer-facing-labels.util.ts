/**
 * Customer-facing labels must never expose upstream vendors / gateways
 * (PoYo, Suno, fal.ai, etc.). Platform admin tooling may still store the
 * real provider metadata internally.
 */

const EXPLICIT_DISPLAY_NAME_MAP: Record<string, string> = {
  'Suno Music': 'Studio Music',
  'Generate Lyrics': 'Lyrics Writer',
  'Generate Persona': 'Music Persona',
  'Create Music Video': 'Music Video',
  'Generate Music Cover': 'Music Cover',
};

const EXPLICIT_FAMILY_NAME_MAP: Record<string, string> = {
  Suno: 'Music',
};

/** Brands / gateways that must never appear in tenant-facing copy. */
const THIRD_PARTY_BRAND_PATTERN =
  /\b(suno|poyo|wavespeed|fal\.ai|fal ai|replicate|elevenlabs|runway|luma|minimax|hailuo|meshy|tripo|alibaba cloud|byteplus)\b/gi;

const FEATURE_FALLBACK_LABELS: Record<string, string> = {
  textToMusic: 'Studio Music',
  generateLyrics: 'Lyrics Writer',
  generatePersona: 'Music Persona',
  createMusicVideo: 'Music Video',
  generateMusicCover: 'Music Cover',
  textToImage: 'Image Model',
  imageToImage: 'Image Edit Model',
  youtubeThumbnail: 'YouTube Thumbnail',
  textToVideo: 'Video Model',
  imageToVideo: 'Video Edit Model',
  textToSpeech: 'Voice Model',
};

function scrubBrandTokens(value: string): string {
  return value
    .replace(THIRD_PARTY_BRAND_PATTERN, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s\-–—|/]+|[\s\-–—|/]+$/g, '')
    .trim();
}

export function toCustomerFacingModelDisplayName(
  displayName: string | null | undefined,
  featureName?: string | null,
): string {
  const raw = displayName?.trim() ?? '';
  if (!raw) {
    return (
      (featureName && FEATURE_FALLBACK_LABELS[featureName]) || 'Studio Model'
    );
  }

  const mapped = EXPLICIT_DISPLAY_NAME_MAP[raw];
  if (mapped) {
    return mapped;
  }

  const scrubbed = scrubBrandTokens(raw);
  if (!scrubbed) {
    return (
      (featureName && FEATURE_FALLBACK_LABELS[featureName]) || 'Studio Model'
    );
  }

  return scrubbed;
}

export function toCustomerFacingFamilyName(
  familyName: string | null | undefined,
): string | null {
  if (!familyName?.trim()) {
    return null;
  }
  const raw = familyName.trim();
  if (EXPLICIT_FAMILY_NAME_MAP[raw]) {
    return EXPLICIT_FAMILY_NAME_MAP[raw];
  }
  const scrubbed = scrubBrandTokens(raw);
  return scrubbed || null;
}

export function containsThirdPartyBrand(
  value: string | null | undefined,
): boolean {
  if (!value?.trim()) {
    return false;
  }
  THIRD_PARTY_BRAND_PATTERN.lastIndex = 0;
  return THIRD_PARTY_BRAND_PATTERN.test(value);
}
