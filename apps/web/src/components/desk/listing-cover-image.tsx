'use client';

import { useState } from 'react';
import {
  listingCoverImageUrl,
  listingStockPhotoForSlug,
} from '../../lib/listing-cover-image';
import { cn } from '@saas/ui';

export function ListingCoverImage({
  slug,
  primaryImageUrl,
  title,
  className,
}: {
  slug: string;
  primaryImageUrl: string | null;
  title: string;
  className?: string;
}) {
  const primary = listingCoverImageUrl({ slug, primaryImageUrl });
  const fallback = listingStockPhotoForSlug(slug);
  const [src, setSrc] = useState(primary);

  return (
    <img
      src={src}
      alt=""
      className={cn('h-full w-full object-cover', className)}
      onError={() => {
        if (src !== fallback) {
          setSrc(fallback);
          return;
        }
      }}
      aria-label={title}
    />
  );
}
