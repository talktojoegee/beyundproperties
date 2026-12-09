export type ListingsBrowseParams = {
  page?: number;
  q?: string;
  type?: 'all' | 'sale' | 'rent' | 'lease';
};

export function listingsBrowseHref({
  page = 1,
  q = '',
  type = 'all',
}: ListingsBrowseParams) {
  const query = new URLSearchParams();
  if (page > 1) query.set('page', String(page));
  if (q.trim()) query.set('q', q.trim());
  if (type !== 'all') query.set('type', type);
  const suffix = query.toString();
  return suffix ? `/listings?${suffix}` : '/listings';
}

export function listingDetailHref(slug: string) {
  return `/listings/${slug}`;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isListingUuid(ref: string) {
  return UUID_RE.test(ref);
}
