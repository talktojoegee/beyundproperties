'use client';

import { usePropertyListing } from '@saas/hooks';
import { Button } from '@saas/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { PropertyListingDetailView } from '../../../../../components/properties/property-listing-detail-view';
import { PropertyListingsAddonGate } from '../../../../../components/properties/property-listings-addon-gate';

export default function PropertyListingDetailPage() {
  const params = useParams<{ id: string }>();
  const { data: listing, isLoading, error } = usePropertyListing(params.id);

  return (
    <PropertyListingsAddonGate
      title={listing?.title ?? 'Listing'}
      description="Marketing listing details, media, and lead capture"
      action={
        <Link href="/dashboard/properties/listing">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to listings
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      ) : error || !listing ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Listing not found.
        </div>
      ) : (
        <PropertyListingDetailView listing={listing} />
      )}
    </PropertyListingsAddonGate>
  );
}
