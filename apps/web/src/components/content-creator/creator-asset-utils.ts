import type { CreatorPostDto } from '@saas/hooks';

export type ComposerMediaSelection = {
  mediaAssetId: string;
  url?: string;
  mimeType?: string | null;
  fileName?: string;
  isExternal?: boolean;
};

export type CreatorAssetKind = 'image' | 'video' | 'audio' | 'other';

export interface CreatorAssetPreview {
  url: string;
  mimeType: string | null;
  kind: CreatorAssetKind;
  fileName?: string | null;
}

export function assetKindFromMime(mimeType?: string | null): CreatorAssetKind {
  if (!mimeType) {
    return 'other';
  }
  if (mimeType.startsWith('image/')) {
    return 'image';
  }
  if (mimeType.startsWith('video/')) {
    return 'video';
  }
  if (mimeType.startsWith('audio/')) {
    return 'audio';
  }
  return 'other';
}

export function truncateText(text: string, max = 120): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) {
    return trimmed;
  }
  return `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

export function getPostPrimaryAsset(
  post: CreatorPostDto,
): CreatorAssetPreview | null {
  for (const variant of post.variants) {
    const sorted = [...variant.media].sort((a, b) => a.sortOrder - b.sortOrder);
    for (const media of sorted) {
      if (!media.url) {
        continue;
      }
      const kind = assetKindFromMime(media.mimeType);
      if (kind !== 'other') {
        return {
          url: media.url,
          mimeType: media.mimeType,
          kind,
          fileName: post.title,
        };
      }
    }
  }
  return null;
}

export function variantMediaToComposerSelections(
  media: Array<{
    id: string;
    mediaAssetId?: string | null;
    url?: string | null;
    mimeType?: string | null;
  }>,
): ComposerMediaSelection[] {
  return (media ?? [])
    .filter((item) => item.url || item.mediaAssetId)
    .map((item) => ({
      mediaAssetId: item.mediaAssetId ?? `external:${item.id}`,
      url: item.url ?? undefined,
      mimeType: item.mimeType,
      isExternal: !item.mediaAssetId,
    }));
}

export function composerMediaToApiPayload(media: ComposerMediaSelection[]) {
  return media.map((item, index) => ({
    mediaAssetId: item.isExternal ? undefined : item.mediaAssetId || undefined,
    url: item.url,
    mimeType: item.mimeType ?? undefined,
    sortOrder: index,
  }));
}

export function getPostPromptExcerpt(post: CreatorPostDto, max = 110): string {
  const prompt = getPostFullPrompt(post);
  if (prompt) {
    return truncateText(prompt, max);
  }
  return 'Untitled';
}

export function getPostFullPrompt(post: CreatorPostDto): string | null {
  const studio = parseStudioMetadata(post.metadata);
  if (studio?.generationPrompt?.trim()) {
    return studio.generationPrompt.trim();
  }

  const title = post.title?.trim() || null;
  const caption = post.variants
    .find((variant) => variant.caption?.trim())
    ?.caption?.trim();

  // Legacy studio rows stored the full prompt in caption — show it in the
  // Generation prompt panel only; composer/publish treat it as non-caption.
  if (
    studio &&
    caption &&
    title &&
    caption.startsWith(title) &&
    caption.length > title.length
  ) {
    return caption;
  }

  if (title) {
    return title;
  }

  if (studio) {
    return null;
  }

  return caption ?? null;
}

export function parseStudioMetadata(metadata: unknown) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return null;
  }

  const record = metadata as Record<string, unknown>;
  if (record.source !== 'studio') {
    return null;
  }

  return {
    featureName:
      typeof record.featureName === 'string' ? record.featureName : undefined,
    modelKey: typeof record.modelKey === 'string' ? record.modelKey : undefined,
    domain: typeof record.domain === 'string' ? record.domain : undefined,
    generationJobId:
      typeof record.generationJobId === 'string'
        ? record.generationJobId
        : undefined,
    generationPrompt:
      typeof record.generationPrompt === 'string'
        ? record.generationPrompt
        : undefined,
    storage: typeof record.storage === 'string' ? record.storage : undefined,
  };
}

/** True when a variant caption is still the studio generation prompt (legacy bug). */
export function isStudioPromptUsedAsCaption(
  post: CreatorPostDto,
  caption: string | null | undefined,
): boolean {
  const text = caption?.trim() ?? '';
  if (!text) return false;

  const studio = parseStudioMetadata(post.metadata);
  if (!studio) return false;

  const prompt = studio.generationPrompt?.trim() || post.title?.trim() || '';
  if (!prompt) return false;
  if (text === prompt) return true;
  return (
    prompt.length >= 20 &&
    text.startsWith(prompt) &&
    text.length > prompt.length
  );
}

export function buildStudioReuseUrl(
  contentType: string,
  postId: string,
): string | null {
  if (contentType === 'image') {
    return `/dashboard/content-creator/studios/image?feature=imageToImage&sourcePostId=${postId}`;
  }
  if (contentType === 'video') {
    return `/dashboard/content-creator/studios/video?feature=imageToVideo&sourcePostId=${postId}`;
  }
  return null;
}

export function defaultAssetFileName(
  kind: CreatorAssetKind,
  title?: string | null,
  fallback = 'creative-asset',
) {
  const base =
    (title?.trim() || fallback)
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || fallback;

  const ext =
    kind === 'image'
      ? '.png'
      : kind === 'video'
        ? '.mp4'
        : kind === 'audio'
          ? '.mp3'
          : '';

  return `${base}${ext}`;
}

export async function downloadCreatorAsset(url: string, fileName: string) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Download failed');
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(objectUrl);
  } catch {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.click();
  }
}
