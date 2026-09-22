import { Prisma } from '../../src/generated/prisma/client';

const POYO_PROVIDER_NAME = 'PoYo';

const FEATURE_SEEDS = [
  { domain: 'Image' as const, featureName: 'textToImage' },
  { domain: 'Image' as const, featureName: 'imageToImage' },
  { domain: 'Image' as const, featureName: 'youtubeThumbnail' },
  { domain: 'Video' as const, featureName: 'textToVideo' },
  { domain: 'Video' as const, featureName: 'imageToVideo' },
  { domain: 'Audio' as const, featureName: 'textToMusic' },
  { domain: 'Audio' as const, featureName: 'generateLyrics' },
  { domain: 'Audio' as const, featureName: 'generatePersona' },
  { domain: 'Audio' as const, featureName: 'createMusicVideo' },
  { domain: 'Audio' as const, featureName: 'generateMusicCover' },
];

const FAMILY_SEEDS = [
  { domain: 'Image' as const, name: 'GPT Image' },
  { domain: 'Image' as const, name: 'Nano Banana' },
  { domain: 'Image' as const, name: 'Seedream' },
  { domain: 'Image' as const, name: 'Grok Imagine' },
  { domain: 'Image' as const, name: 'Qwen Image' },
  { domain: 'Image' as const, name: 'Flux' },
  { domain: 'Image' as const, name: 'Wan Image' },
  { domain: 'Video' as const, name: 'Seedance' },
  { domain: 'Video' as const, name: 'Kling' },
  { domain: 'Audio' as const, name: 'Music' },
];

const ASPECT_RATIO_SEEDS = [
  { name: 'Square', ratio: '1:1', usage: 'Instagram posts, profile images' },
  { name: 'Portrait', ratio: '4:5', usage: 'Instagram feed' },
  { name: 'Vertical', ratio: '9:16', usage: 'TikTok, Reels, Shorts' },
  { name: 'Widescreen', ratio: '16:9', usage: 'YouTube, landscape video' },
  { name: 'Standard', ratio: '4:3', usage: 'Legacy displays' },
  { name: 'Portrait Standard', ratio: '3:4', usage: 'Portrait posts' },
  { name: 'Cinematic', ratio: '21:9', usage: 'Cinematic compositions' },
];

const RESOLUTION_SEEDS = [
  { name: '720p', resolution: '1280x720' },
  { name: '1080p', resolution: '1920x1080' },
  { name: '2K', resolution: '2048x2048' },
  { name: '4K', resolution: '3840x2160' },
];

/** Legacy / incorrect provider IDs that must not remain Active. */
const INACTIVE_PROVIDER_MODEL_IDS = [
  'nano-banana-2-api',
  'seedream-5-0-pro',
  'seedream-5-0-pro-edit',
  'seedream-5-0-lite',
  'seedream-5-0-lite-edit',
];

interface RegistrySeed {
  displayName: string;
  providerModelId: string;
  domain: 'Image' | 'Video' | 'Audio';
  featureName: string;
  familyName: string;
  maxResolution?: string;
  maxDurationSec?: number;
  creditsPerGen: number;
  providerCostUsd: number;
  avgGenTimeSec: number;
  reference?: string;
}

/**
 * PoYo providerModelId values must match docs.poyo.ai exactly
 * (dots vs dashes matter — e.g. seedream-5.0-pro, not seedream-5-0-pro).
 *
 * Image models that use a separate *-edit ID get a dedicated imageToImage row.
 * Unified models (same ID for T2I + I2I) are seeded once per feature with the same ID.
 */
const REGISTRY_SEEDS: RegistrySeed[] = [
  // —— GPT Image ——
  {
    displayName: 'GPT Image 2',
    providerModelId: 'gpt-image-2',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'GPT Image',
    maxResolution: '2K',
    creditsPerGen: 0.01,
    providerCostUsd: 0.01,
    avgGenTimeSec: 25,
    reference: 'https://poyo.ai/models/gpt-image-2',
  },
  {
    displayName: 'GPT Image 2',
    providerModelId: 'gpt-image-2-edit',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'GPT Image',
    maxResolution: '2K',
    creditsPerGen: 0.01,
    providerCostUsd: 0.01,
    avgGenTimeSec: 30,
    reference: 'https://poyo.ai/models/gpt-image-2',
  },
  {
    displayName: 'YouTube Thumbnail',
    providerModelId: 'gpt-image-2',
    domain: 'Image',
    featureName: 'youtubeThumbnail',
    familyName: 'GPT Image',
    maxResolution: '1080p',
    creditsPerGen: 1,
    providerCostUsd: 0.04,
    avgGenTimeSec: 180,
    reference: 'https://poyo.ai/models/gpt-image-2',
  },

  // —— Nano Banana ——
  {
    displayName: 'Nano Banana 2 Lite',
    providerModelId: 'nano-banana-2-lite',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Nano Banana',
    maxResolution: '1080p',
    creditsPerGen: 0.01,
    providerCostUsd: 0.01,
    avgGenTimeSec: 12,
    reference: 'https://poyo.ai/models/nano-banana-2-lite',
  },
  {
    displayName: 'Nano Banana 2 Lite',
    providerModelId: 'nano-banana-2-lite-edit',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Nano Banana',
    maxResolution: '1080p',
    creditsPerGen: 0.01,
    providerCostUsd: 0.01,
    avgGenTimeSec: 15,
    reference: 'https://poyo.ai/models/nano-banana-2-lite',
  },
  {
    displayName: 'Nano Banana 2',
    providerModelId: 'nano-banana-2-new',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Nano Banana',
    maxResolution: '2K',
    creditsPerGen: 0.02,
    providerCostUsd: 0.02,
    avgGenTimeSec: 20,
    reference: 'https://poyo.ai/models/nano-banana-2',
  },
  {
    displayName: 'Nano Banana 2',
    providerModelId: 'nano-banana-2-new-edit',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Nano Banana',
    maxResolution: '2K',
    creditsPerGen: 0.02,
    providerCostUsd: 0.02,
    avgGenTimeSec: 22,
    reference: 'https://poyo.ai/models/nano-banana-2',
  },
  {
    displayName: 'Nano Banana Pro',
    providerModelId: 'nano-banana-pro',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Nano Banana',
    maxResolution: '4K',
    creditsPerGen: 0.04,
    providerCostUsd: 0.04,
    avgGenTimeSec: 35,
    reference: 'https://poyo.ai/models/nano-banana-pro',
  },
  {
    displayName: 'Nano Banana Pro',
    providerModelId: 'nano-banana-pro-edit',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Nano Banana',
    maxResolution: '4K',
    creditsPerGen: 0.04,
    providerCostUsd: 0.04,
    avgGenTimeSec: 40,
    reference: 'https://poyo.ai/models/nano-banana-pro',
  },

  // —— Seedream ——
  {
    displayName: 'Seedream 5.0 Pro',
    providerModelId: 'seedream-5.0-pro',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Seedream',
    maxResolution: '2K',
    creditsPerGen: 0.075,
    providerCostUsd: 0.075,
    avgGenTimeSec: 40,
    reference: 'https://poyo.ai/models/seedream-5-0-pro',
  },
  {
    displayName: 'Seedream 5.0 Pro',
    providerModelId: 'seedream-5.0-pro-edit',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Seedream',
    maxResolution: '2K',
    creditsPerGen: 0.075,
    providerCostUsd: 0.075,
    avgGenTimeSec: 45,
    reference: 'https://poyo.ai/models/seedream-5-0-pro',
  },
  {
    displayName: 'Seedream 5.0 Lite',
    providerModelId: 'seedream-5.0-lite',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Seedream',
    maxResolution: '2K',
    creditsPerGen: 0.04,
    providerCostUsd: 0.04,
    avgGenTimeSec: 28,
    reference: 'https://poyo.ai/models/seedream-5-0-lite',
  },
  {
    displayName: 'Seedream 5.0 Lite',
    providerModelId: 'seedream-5.0-lite-edit',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Seedream',
    maxResolution: '2K',
    creditsPerGen: 0.04,
    providerCostUsd: 0.04,
    avgGenTimeSec: 30,
    reference: 'https://poyo.ai/models/seedream-5-0-lite',
  },
  {
    displayName: 'Seedream 4.5',
    providerModelId: 'seedream-4.5',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Seedream',
    maxResolution: '4K',
    creditsPerGen: 0.05,
    providerCostUsd: 0.05,
    avgGenTimeSec: 35,
    reference: 'https://poyo.ai/models/seedream-4-5',
  },
  {
    displayName: 'Seedream 4.5',
    providerModelId: 'seedream-4.5-edit',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Seedream',
    maxResolution: '4K',
    creditsPerGen: 0.05,
    providerCostUsd: 0.05,
    avgGenTimeSec: 38,
    reference: 'https://poyo.ai/models/seedream-4-5',
  },

  // —— Grok Imagine ——
  {
    displayName: 'Grok Imagine Image 2.0',
    providerModelId: 'grok-imagine-image-2.0',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Grok Imagine',
    maxResolution: '2K',
    creditsPerGen: 0.04,
    providerCostUsd: 0.04,
    avgGenTimeSec: 30,
    reference: 'https://poyo.ai/models/grok-imagine-image-2-0',
  },
  {
    displayName: 'Grok Imagine Image 2.0',
    providerModelId: 'grok-imagine-image-2.0',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Grok Imagine',
    maxResolution: '2K',
    creditsPerGen: 0.04,
    providerCostUsd: 0.04,
    avgGenTimeSec: 35,
    reference: 'https://poyo.ai/models/grok-imagine-image-2-0',
  },
  {
    displayName: 'Grok Imagine Image',
    providerModelId: 'grok-imagine-image',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Grok Imagine',
    maxResolution: '1080p',
    creditsPerGen: 0.03,
    providerCostUsd: 0.03,
    avgGenTimeSec: 25,
    reference: 'https://poyo.ai/models/grok-imagine-image',
  },
  {
    displayName: 'Grok Imagine Image',
    providerModelId: 'grok-imagine-image',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Grok Imagine',
    maxResolution: '1080p',
    creditsPerGen: 0.03,
    providerCostUsd: 0.03,
    avgGenTimeSec: 28,
    reference: 'https://poyo.ai/models/grok-imagine-image',
  },

  // —— Qwen Image ——
  {
    displayName: 'Qwen Image 3.0',
    providerModelId: 'qwen-image-3',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Qwen Image',
    maxResolution: '2K',
    creditsPerGen: 0.024,
    providerCostUsd: 0.024,
    avgGenTimeSec: 28,
    reference: 'https://poyo.ai/models/qwen-image-3',
  },
  {
    displayName: 'Qwen Image 3.0',
    providerModelId: 'qwen-image-3',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Qwen Image',
    maxResolution: '2K',
    creditsPerGen: 0.024,
    providerCostUsd: 0.024,
    avgGenTimeSec: 30,
    reference: 'https://poyo.ai/models/qwen-image-3',
  },
  {
    displayName: 'Qwen Image 3.0 Pro',
    providerModelId: 'qwen-image-3-pro',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Qwen Image',
    maxResolution: '2K',
    creditsPerGen: 0.032,
    providerCostUsd: 0.032,
    avgGenTimeSec: 35,
    reference: 'https://poyo.ai/models/qwen-image-3',
  },
  {
    displayName: 'Qwen Image 3.0 Pro',
    providerModelId: 'qwen-image-3-pro',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Qwen Image',
    maxResolution: '2K',
    creditsPerGen: 0.032,
    providerCostUsd: 0.032,
    avgGenTimeSec: 38,
    reference: 'https://poyo.ai/models/qwen-image-3',
  },

  // —— Flux ——
  {
    displayName: 'Flux 2 Pro',
    providerModelId: 'flux-2-pro',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Flux',
    maxResolution: '2K',
    creditsPerGen: 0.05,
    providerCostUsd: 0.05,
    avgGenTimeSec: 35,
    reference: 'https://poyo.ai/models/flux-2',
  },
  {
    displayName: 'Flux 2 Pro',
    providerModelId: 'flux-2-pro-edit',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Flux',
    maxResolution: '2K',
    creditsPerGen: 0.05,
    providerCostUsd: 0.05,
    avgGenTimeSec: 40,
    reference: 'https://poyo.ai/models/flux-2',
  },
  {
    displayName: 'Flux 2 Flex',
    providerModelId: 'flux-2-flex',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Flux',
    maxResolution: '2K',
    creditsPerGen: 0.035,
    providerCostUsd: 0.035,
    avgGenTimeSec: 30,
    reference: 'https://poyo.ai/models/flux-2',
  },
  {
    displayName: 'Flux 2 Flex',
    providerModelId: 'flux-2-flex-edit',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Flux',
    maxResolution: '2K',
    creditsPerGen: 0.035,
    providerCostUsd: 0.035,
    avgGenTimeSec: 32,
    reference: 'https://poyo.ai/models/flux-2',
  },

  // —— Wan Image (unified) ——
  {
    displayName: 'Wan 2.7 Image',
    providerModelId: 'wan-2.7-image',
    domain: 'Image',
    featureName: 'textToImage',
    familyName: 'Wan Image',
    maxResolution: '1080p',
    creditsPerGen: 0.03,
    providerCostUsd: 0.03,
    avgGenTimeSec: 30,
    reference: 'https://poyo.ai/models/wan-2-7-image',
  },
  {
    displayName: 'Wan 2.7 Image',
    providerModelId: 'wan-2.7-image',
    domain: 'Image',
    featureName: 'imageToImage',
    familyName: 'Wan Image',
    maxResolution: '1080p',
    creditsPerGen: 0.03,
    providerCostUsd: 0.03,
    avgGenTimeSec: 32,
    reference: 'https://poyo.ai/models/wan-2-7-image',
  },

  // —— Video (unchanged) ——
  {
    displayName: 'Seedance 2',
    providerModelId: 'seedance-2',
    domain: 'Video',
    featureName: 'textToVideo',
    familyName: 'Seedance',
    maxResolution: '1080p',
    maxDurationSec: 10,
    creditsPerGen: 0.045,
    providerCostUsd: 0.045,
    avgGenTimeSec: 90,
    reference: 'https://poyo.ai/models/seedance-2',
  },
  {
    displayName: 'Seedance 2',
    providerModelId: 'seedance-2',
    domain: 'Video',
    featureName: 'imageToVideo',
    familyName: 'Seedance',
    maxResolution: '1080p',
    maxDurationSec: 10,
    creditsPerGen: 0.045,
    providerCostUsd: 0.045,
    avgGenTimeSec: 95,
    reference: 'https://poyo.ai/models/seedance-2',
  },
  {
    displayName: 'Seedance 2.5',
    providerModelId: 'seedance-2-5',
    domain: 'Video',
    featureName: 'textToVideo',
    familyName: 'Seedance',
    maxResolution: '1080p',
    maxDurationSec: 15,
    creditsPerGen: 0.085,
    providerCostUsd: 0.085,
    avgGenTimeSec: 120,
    reference: 'https://poyo.ai/models/seedance-2-5',
  },
  {
    displayName: 'Kling 3.0',
    providerModelId: 'kling-3-api',
    domain: 'Video',
    featureName: 'textToVideo',
    familyName: 'Kling',
    maxResolution: '1080p',
    maxDurationSec: 10,
    creditsPerGen: 0.135,
    providerCostUsd: 0.135,
    avgGenTimeSec: 100,
    reference: 'https://poyo.ai/models/kling-3-0',
  },
  {
    displayName: 'Studio Music',
    providerModelId: 'generate-music',
    domain: 'Audio',
    featureName: 'textToMusic',
    familyName: 'Music',
    maxDurationSec: 360,
    creditsPerGen: 0.1,
    providerCostUsd: 0.1,
    avgGenTimeSec: 90,
    reference: 'https://poyo.ai/models/generate-music',
  },
  {
    displayName: 'Lyrics Writer',
    providerModelId: 'generate-lyrics',
    domain: 'Audio',
    featureName: 'generateLyrics',
    familyName: 'Music',
    creditsPerGen: 0.005,
    providerCostUsd: 0.005,
    avgGenTimeSec: 30,
    reference: 'https://poyo.ai/models/generate-lyrics',
  },
  {
    displayName: 'Music Persona',
    providerModelId: 'generate-persona',
    domain: 'Audio',
    featureName: 'generatePersona',
    familyName: 'Music',
    creditsPerGen: 0.005,
    providerCostUsd: 0.005,
    avgGenTimeSec: 30,
    reference: 'https://poyo.ai/models/generate-persona',
  },
  {
    displayName: 'Music Video',
    providerModelId: 'create-music-video',
    domain: 'Audio',
    featureName: 'createMusicVideo',
    familyName: 'Music',
    creditsPerGen: 0.02,
    providerCostUsd: 0.02,
    avgGenTimeSec: 120,
    reference: 'https://poyo.ai/models/create-music-video',
  },
  {
    displayName: 'Music Cover',
    providerModelId: 'generate-music-cover',
    domain: 'Audio',
    featureName: 'generateMusicCover',
    familyName: 'Music',
    maxDurationSec: 360,
    creditsPerGen: 0.005,
    providerCostUsd: 0.005,
    avgGenTimeSec: 90,
    reference: 'https://poyo.ai/models/generate-music-cover',
  },
];

function resolutionIdsFor(
  maxResolution: string | undefined,
  resolutionMap: Map<string, string>,
): string[] {
  const ids: string[] = [];
  if (!maxResolution) {
    return ids;
  }

  if (maxResolution === '1080p' || maxResolution === '2K') {
    const id1080 = resolutionMap.get('1080p');
    const id2k = resolutionMap.get('2K');
    if (id1080) ids.push(id1080);
    if (maxResolution === '2K' && id2k) ids.push(id2k);
  }
  if (maxResolution === '4K') {
    const id = resolutionMap.get('4K');
    if (id) ids.push(id);
  }
  return ids;
}

export async function seedModelRegistry(tx: Prisma.TransactionClient) {
  const apiKey = process.env['POYO_API_KEY']?.trim();
  const baseUrl =
    process.env['POYO_API_BASE_URL']?.trim() || 'https://api.poyo.ai';

  if (!apiKey) {
    console.warn(
      '[seed] POYO_API_KEY not set — skipping PoYo provider and registry seed.',
    );
    return;
  }

  let provider = await tx.modelProvider.findFirst({
    where: { providerName: POYO_PROVIDER_NAME },
  });
  if (!provider) {
    provider = await tx.modelProvider.create({
      data: {
        providerName: POYO_PROVIDER_NAME,
        baseUrl,
        apiKey,
        status: 'Active',
      },
    });
  } else {
    provider = await tx.modelProvider.update({
      where: { id: provider.id },
      data: { baseUrl, apiKey, status: 'Active' },
    });
  }

  for (const feature of FEATURE_SEEDS) {
    await tx.modelFeature.upsert({
      where: {
        domain_featureName: {
          domain: feature.domain,
          featureName: feature.featureName,
        },
      },
      create: { ...feature, status: 'Active' },
      update: { status: 'Active' },
    });
  }

  const familyMap = new Map<string, string>();
  for (const family of FAMILY_SEEDS) {
    const row = await tx.modelFamily.upsert({
      where: {
        domain_name: { domain: family.domain, name: family.name },
      },
      create: { ...family, status: 'Active' },
      update: { status: 'Active' },
    });
    familyMap.set(`${family.domain}:${family.name}`, row.id);
  }

  const resolutionMap = new Map<string, string>();
  for (const resolution of RESOLUTION_SEEDS) {
    const existing = await tx.modelResolution.findFirst({
      where: { name: resolution.name },
    });
    const row = existing
      ? await tx.modelResolution.update({
          where: { id: existing.id },
          data: { resolution: resolution.resolution, status: 'Active' },
        })
      : await tx.modelResolution.create({
          data: { ...resolution, status: 'Active' },
        });
    resolutionMap.set(resolution.name, row.id);
  }

  for (const aspect of ASPECT_RATIO_SEEDS) {
    const existing = await tx.modelAspectRatio.findFirst({
      where: { ratio: aspect.ratio },
    });
    if (existing) {
      await tx.modelAspectRatio.update({
        where: { id: existing.id },
        data: {
          name: aspect.name,
          usage: aspect.usage,
          status: 'Active',
        },
      });
    } else {
      await tx.modelAspectRatio.create({
        data: { ...aspect, status: 'Active' },
      });
    }
  }

  for (const entry of REGISTRY_SEEDS) {
    const familyId = familyMap.get(`${entry.domain}:${entry.familyName}`);
    const resolutionIds = resolutionIdsFor(entry.maxResolution, resolutionMap);

    const existing = await tx.modelRegistryEntry.findFirst({
      where: {
        providerModelId: entry.providerModelId,
        featureName: entry.featureName,
        domain: entry.domain,
      },
    });

    const data = {
      displayName: entry.displayName,
      providerModelId: entry.providerModelId,
      domain: entry.domain,
      featureName: entry.featureName,
      providerId: provider.id,
      familyId: familyId ?? null,
      resolutionIds,
      maxResolution: entry.maxResolution ?? null,
      maxDurationSec: entry.maxDurationSec ?? 0,
      creditsPerGen: new Prisma.Decimal(entry.creditsPerGen),
      providerCostUsd: new Prisma.Decimal(entry.providerCostUsd),
      avgGenTimeSec: entry.avgGenTimeSec,
      reference: entry.reference ?? null,
      status: 'Active' as const,
    };

    if (existing) {
      await tx.modelRegistryEntry.update({
        where: { id: existing.id },
        data: {
          ...data,
          // Admin-tuned YouTube Thumbnail rates must survive re-seed.
          ...(entry.featureName === 'youtubeThumbnail'
            ? { creditsPerGen: existing.creditsPerGen }
            : {}),
        },
      });
    } else {
      await tx.modelRegistryEntry.create({ data });
    }
  }

  await tx.modelRegistryEntry.updateMany({
    where: {
      providerModelId: { in: INACTIVE_PROVIDER_MODEL_IDS },
    },
    data: { status: 'Inactive' },
  });

  // Deactivate stale imageToImage rows that still point at base (non-edit) IDs
  // when a dedicated *-edit entry is the canonical one.
  const editOnlyBases = [
    'gpt-image-2',
    'nano-banana-pro',
    'nano-banana-2-lite',
    'nano-banana-2-new',
    'seedream-5.0-pro',
    'seedream-5.0-lite',
    'seedream-4.5',
    'flux-2-pro',
    'flux-2-flex',
  ];
  await tx.modelRegistryEntry.updateMany({
    where: {
      domain: 'Image',
      featureName: 'imageToImage',
      providerModelId: { in: editOnlyBases },
    },
    data: { status: 'Inactive' },
  });

  const imageCount = REGISTRY_SEEDS.filter((e) => e.domain === 'Image').length;
  console.log(
    `[seed] Model registry: PoYo provider, ${FEATURE_SEEDS.length} features, ${REGISTRY_SEEDS.length} models (${imageCount} image), ${ASPECT_RATIO_SEEDS.length} aspect ratios.`,
  );
}
