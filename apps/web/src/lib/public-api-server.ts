import { getApiBaseUrl } from '@saas/api-client';
import type {
  PaginatedDto,
  PublicPropertyListingCardDto,
  PublicPropertyListingDto,
} from '@saas/types';

type ApiEnvelope<T> = {
  success: boolean;
  data?: T;
  error?: { message?: string };
};

async function readPublicApi<T>(path: string): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });

  const body = (await response.json()) as ApiEnvelope<T>;

  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.error?.message ?? 'Request failed');
  }

  return body.data;
}

export type FetchPublicListingsInput = {
  page?: number;
  limit?: number;
  search?: string;
  listingType?: 'sale' | 'rent' | 'lease';
};

export async function fetchPublicListings(
  input: FetchPublicListingsInput = {},
): Promise<PaginatedDto<PublicPropertyListingCardDto>> {
  const params = new URLSearchParams({
    page: String(input.page ?? 1),
    limit: String(input.limit ?? 12),
  });
  if (input.search?.trim()) params.set('search', input.search.trim());
  if (input.listingType) params.set('listingType', input.listingType);

  return readPublicApi<PaginatedDto<PublicPropertyListingCardDto>>(
    `/public/property-listings?${params.toString()}`,
  );
}

export async function fetchPublicListing(
  ref: string,
): Promise<PublicPropertyListingDto> {
  return readPublicApi<PublicPropertyListingDto>(
    `/public/property-listings/${encodeURIComponent(ref)}`,
  );
}
