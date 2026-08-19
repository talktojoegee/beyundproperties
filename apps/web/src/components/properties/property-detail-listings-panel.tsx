'use client';

import { usePropertyListings } from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Megaphone, Plus } from 'lucide-react';
import Link from 'next/link';
import { ListingPriceDisplay } from './listing-price-display';
import {
  getListingStatusBadgeTone,
  getListingStatusLabel,
  getListingTypeLabel,
} from '../../lib/property-listing-utils';

export function PropertyDetailListingsPanel({
  propertyId,
}: {
  propertyId: string;
}) {
  const { data, isLoading } = usePropertyListings({
    propertyId,
    page: 1,
    limit: 20,
  });

  const listings = data?.data ?? [];

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-brand-600" />
            Marketing Listings
          </span>
        }
        action={
          <Link
            href={`/dashboard/properties/listings/new?propertyId=${propertyId}`}
          >
            <Button type="button" size="sm" variant="outline">
              <Plus className="h-4 w-4" />
              New listing
            </Button>
          </Link>
        }
      />
      <CardBody className="p-0">
        {isLoading ? (
          <p className="p-5 text-sm text-slate-500">Loading listings...</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Title</Th>
                <Th>Type</Th>
                <Th>Price</Th>
                <Th>Status</Th>
                <Th>Views</Th>
              </tr>
            </thead>
            <tbody>
              {listings.length === 0 ? (
                <EmptyRow
                  colSpan={6}
                  message="No marketing listings for this property yet."
                />
              ) : (
                listings.map((listing) => (
                  <tr key={listing.id}>
                    <Td>
                      <Link
                        href={`/dashboard/properties/listings/${listing.id}`}
                        className="font-mono text-xs text-brand-600 hover:underline"
                      >
                        {listing.listingCode ?? '—'}
                      </Link>
                    </Td>
                    <Td>
                      <Link
                        href={`/dashboard/properties/listings/${listing.id}`}
                        className="font-medium text-slate-900 hover:text-brand-600 dark:text-slate-100"
                      >
                        {listing.title}
                      </Link>
                    </Td>
                    <Td>{getListingTypeLabel(listing.listingType)}</Td>
                    <Td>
                      <ListingPriceDisplay
                        listingType={listing.listingType}
                        price={listing.price}
                        rentalPrice={listing.rentalPrice}
                        currency={listing.currency}
                        compact
                        emptyFallback="—"
                        className="inline-flex items-baseline gap-1"
                      />
                    </Td>
                    <Td>
                      <Badge tone={getListingStatusBadgeTone(listing.status)}>
                        {getListingStatusLabel(listing.status)}
                      </Badge>
                    </Td>
                    <Td>{listing.viewCount}</Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        )}
      </CardBody>
    </Card>
  );
}
