export type CreatorReferenceSourceType = 'text' | 'post' | 'url';

export function isValidCreatorSourceUrl(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function creatorSourceApiFields(input: {
  sourceOrigin: CreatorReferenceSourceType;
  sourceUrl: string;
  resolvedSourceUrl: string;
  selectedPostId: string;
}): {
  sourceType: CreatorReferenceSourceType;
  sourceUrl?: string;
  sourcePostId?: string;
} {
  if (input.sourceOrigin === 'url') {
    const url = (input.resolvedSourceUrl || input.sourceUrl).trim();
    return {
      sourceType: 'url',
      sourceUrl: url || undefined,
    };
  }
  if (input.sourceOrigin === 'post' && input.selectedPostId) {
    return {
      sourceType: 'post',
      sourcePostId: input.selectedPostId,
    };
  }
  return { sourceType: 'text' };
}
