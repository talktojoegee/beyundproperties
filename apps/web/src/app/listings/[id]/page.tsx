import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PropertyListingDeskDetail } from '../../../components/desk/property-listing-desk-detail';
import {
  isListingUuid,
  listingDetailHref,
} from '../../../lib/listings-public-url';
import {
  fetchPublicListing,
  fetchPublicListings,
} from '../../../lib/public-api-server';

type Params = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id: ref } = await params;
  try {
    const listing = await fetchPublicListing(ref);
    const location = [listing.property.city, listing.property.state]
      .filter(Boolean)
      .join(', ');
    return {
      title: `${listing.title} — Beyund`,
      description:
        listing.headline ??
        (location
          ? `${getListingTypeLabel(listing.listingType)} in ${location}.`
          : `Published property listing on Beyund.`),
    };
  } catch {
    return { title: 'Listing — Beyund' };
  }
}

function getListingTypeLabel(type: string) {
  switch (type) {
    case 'sale':
      return 'Home for sale';
    case 'rent':
      return 'Home for rent';
    case 'lease':
      return 'Space for lease';
    default:
      return 'Property listing';
  }
}

export default async function PublicPropertyListingPage({
  params,
}: {
  params: Params;
}) {
  const { id: ref } = await params;

  let listing;
  try {
    listing = await fetchPublicListing(ref);
  } catch {
    notFound();
  }

  if (isListingUuid(ref) && listing.slug) {
    redirect(listingDetailHref(listing.slug));
  }

  const similarResult = await fetchPublicListings({ limit: 8 });
  const similar = similarResult.data
    .filter((item) => item.slug !== listing.slug)
    .slice(0, 3);

  return <PropertyListingDeskDetail listing={listing} similar={similar} />;
}
