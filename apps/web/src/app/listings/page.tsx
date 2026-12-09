import type { Metadata } from 'next';
import { PropertyListingsPublicPage } from '../../components/desk/property-listings-public-page';
import { fetchPublicListings } from '../../lib/public-api-server';

export const metadata: Metadata = {
  title: 'Property listing — Beyund',
  description:
    'Browse homes for rent, lease, and sale published by property companies on Beyund.',
};

type SearchParams = Promise<{
  page?: string;
  q?: string;
  type?: string;
}>;

const LISTING_TYPES = new Set(['sale', 'rent', 'lease']);

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? '1') || 1);
  const q = params.q ?? '';
  const rawType = params.type ?? 'all';
  const listingType =
    rawType === 'all' || LISTING_TYPES.has(rawType)
      ? (rawType as 'all' | 'sale' | 'rent' | 'lease')
      : 'all';

  const result = await fetchPublicListings({
    page,
    limit: 9,
    search: q,
    listingType: listingType === 'all' ? undefined : listingType,
  });

  return (
    <PropertyListingsPublicPage
      result={result}
      page={page}
      q={q}
      listingType={listingType}
    />
  );
}
