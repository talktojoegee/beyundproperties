import type { ThumbnailHeadlineOption } from '../contracts/dai-thumbnail-director.contract';

const UNSUPPORTED_CLAIM =
  /\b(guaranteed|proven|scientifically|#1|number one|risk[- ]free|instant results|get rich|cures?|clinically)\b/i;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function titleOverlap(
  headline: string,
  videoTitle?: string | null,
): 'low' | 'medium' | 'high' {
  const title = videoTitle?.trim().toLowerCase();
  if (!title) return 'low';
  const words = headline
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .split(/\s+/)
    .filter((word) => word.length > 2);
  if (!words.length) return 'low';
  const hits = words.filter((word) => title.includes(word)).length;
  const ratio = hits / words.length;
  if (ratio >= 0.75) return 'high';
  if (ratio >= 0.4) return 'medium';
  return 'low';
}

export function claimSupportFromText(
  headline: string,
): ThumbnailHeadlineOption['claimSupport'] {
  if (UNSUPPORTED_CLAIM.test(headline)) return 'unsupported';
  if (/\b(best|always|never|secret)\b/i.test(headline))
    return 'partially_supported';
  return 'supported';
}

export function recalculateHeadlineOption(
  option: ThumbnailHeadlineOption,
  videoTitle?: string | null,
): ThumbnailHeadlineOption {
  const text = option.text.trim();
  const backendClaim = claimSupportFromText(text);
  const claimSupport =
    option.claimSupport === 'unsupported' || backendClaim === 'unsupported'
      ? 'unsupported'
      : backendClaim === 'partially_supported'
        ? 'partially_supported'
        : option.claimSupport;
  return {
    ...option,
    text,
    wordCount: countWords(text),
    characterCount: text.length,
    titleOverlap: titleOverlap(text, videoTitle),
    claimSupport,
  };
}

export function selectSafeHeadline(
  options: ThumbnailHeadlineOption[],
  videoTitle?: string | null,
): string | null {
  const ranked = options
    .map((option) => recalculateHeadlineOption(option, videoTitle))
    .filter(
      (option) =>
        option.claimSupport !== 'unsupported' && option.titleOverlap !== 'high',
    );
  return ranked[0]?.text ?? null;
}
