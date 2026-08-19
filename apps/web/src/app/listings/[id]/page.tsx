import { PropertyListingPublicView } from '../../../components/properties/property-listing-public-view';

export default async function PublicPropertyListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PropertyListingPublicView listingId={id} />;
}
