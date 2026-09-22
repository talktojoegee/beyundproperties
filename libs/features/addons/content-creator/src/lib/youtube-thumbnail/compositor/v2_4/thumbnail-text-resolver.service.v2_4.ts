import type {
  ResolvedThumbnailTextV24,
  ThumbnailCompositeRequest,
} from './thumbnail-compositor.types.v2_4';

function clean(value: string | null | undefined): string | null {
  const v = value?.normalize('NFKC').replace(/\s+/g, ' ').trim();
  return v ? v : null;
}

/**
 * Request/creator fields are authoritative for visible text.
 * Claude may plan placement/style, but may not silently rewrite locked text.
 */
export function resolveThumbnailTextV24(
  request: ThumbnailCompositeRequest,
): ResolvedThumbnailTextV24 {
  const headline = request.includeText ? clean(request.selectedHeadline) : null;
  const subheadline = request.showSubheadline
    ? clean(request.subheadline)
    : null;

  const creatorName = request.showCreatorName
    ? clean(request.creatorName)
    : null;
  const prefix = request.creatorPrefix == null ? 'by' : request.creatorPrefix;
  const byline = creatorName
    ? clean(`${prefix ? `${prefix} ` : ''}${creatorName}`)
    : null;

  const roleTag = request.showCreatorRole ? clean(request.creatorRole) : null;
  const badge = request.showBadge ? clean(request.badgeText) : null;

  return { headline, subheadline, byline, roleTag, badge };
}
