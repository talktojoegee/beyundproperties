import { resolveApiAssetUrl } from './property-utils';

export const LISTING_STOCK_PHOTOS = [
  '/photos/villa-pool.jpg',
  '/photos/airy.jpg',
  '/photos/living-beige.jpg',
  '/photos/bedroom-white.jpg',
  '/photos/office.jpg',
] as const;

function stockPhotoForSlug(slug: string) {
  const seed = [...slug].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return LISTING_STOCK_PHOTOS[seed % LISTING_STOCK_PHOTOS.length];
}

export function listingStockPhotoForSlug(slug: string) {
  return stockPhotoForSlug(slug);
}

export function listingGalleryPhotos(
  slug: string,
  imageUrls: (string | null | undefined)[],
) {
  const resolved = imageUrls
    .map((url) => (url ? resolveApiAssetUrl(url) : null))
    .filter((url, index, all): url is string => {
      return Boolean(url) && all.indexOf(url) === index;
    });

  if (resolved.length > 0) {
    return resolved;
  }

  const seed = [...slug].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return LISTING_STOCK_PHOTOS.map(
    (_, index) =>
      LISTING_STOCK_PHOTOS[(seed + index) % LISTING_STOCK_PHOTOS.length],
  );
}

export function listingCoverImageUrl(listing: {
  slug: string;
  primaryImageUrl: string | null;
}): string {
  if (listing.primaryImageUrl) {
    return resolveApiAssetUrl(listing.primaryImageUrl);
  }
  return stockPhotoForSlug(listing.slug);
}
