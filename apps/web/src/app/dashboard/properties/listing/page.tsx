'use client';

import {
  usePropertyEstatesAll,
  usePropertyListingStats,
  usePropertyListings,
} from '@saas/hooks';
import {
  PROPERTY_LISTING_STATUS_OPTIONS,
  PROPERTY_LISTING_TYPE_OPTIONS,
} from '@saas/constants';
import { ApiError } from '@saas/api-client';
import {
  Button,
  Card,
  CardBody,
  Input,
  Pagination,
  SearchableSelect,
} from '@saas/ui';
import { LayoutGrid, Megaphone, Plus, Search, Table2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { PropertyListingCard } from '../../../../components/properties/property-listing-card';
import { PropertyListingsAddonGate } from '../../../../components/properties/property-listings-addon-gate';

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof TypeError) {
    return 'Cannot reach the API server. Start it with `pnpm dev:api`.';
  }
  return 'Failed to load listings. Check your permissions and tenant context.';
}

export default function PropertyListingPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [listingType, setListingType] = useState('');
  const [estateId, setEstateId] = useState('');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 12;

  const { data: stats } = usePropertyListingStats();
  const { data: estates } = usePropertyEstatesAll();
  const { data, isLoading, error } = usePropertyListings({
    page,
    limit,
    search: search || undefined,
    status: status || undefined,
    listingType: listingType || undefined,
    estateId: estateId || undefined,
    featured: featuredOnly || undefined,
  });

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All listing statuses' },
      ...PROPERTY_LISTING_STATUS_OPTIONS.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  const typeOptions = useMemo(
    () => [
      { value: '', label: 'All listing types' },
      ...PROPERTY_LISTING_TYPE_OPTIONS.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  const estateOptions = useMemo(
    () => [
      { value: '', label: 'All estates' },
      ...(estates ?? []).map((estate) => ({
        value: estate.id,
        label: estate.name,
      })),
    ],
    [estates],
  );

  function applyFilters(event: React.FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput('');
    setSearch('');
    setStatus('');
    setListingType('');
    setEstateId('');
    setFeaturedOnly(false);
    setPage(1);
  }

  return (
    <PropertyListingsAddonGate
      title="Property Listing"
      description="Marketing listings for discovery — publish ads, feature properties, and track performance."
      action={
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/properties/manage">
            <Button variant="outline" size="sm">
              <Table2 className="h-4 w-4" />
              Properties
            </Button>
          </Link>
          <Link href="/dashboard/properties/listings/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Create listing
            </Button>
          </Link>
        </div>
      }
    >
      {stats ? (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Published', value: stats.published },
            { label: 'Drafts', value: stats.draft },
            { label: 'Featured', value: stats.featured },
            { label: 'Inquiries', value: stats.totalInquiries },
          ].map((item) => (
            <Card key={item.label}>
              <CardBody className="py-4">
                <p className="text-sm text-slate-500">{item.label}</p>
                <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {item.value}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      ) : null}

      <Card className="mb-6">
        <CardBody>
          <form
            onSubmit={applyFilters}
            className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(130px,1fr)_minmax(130px,1fr)_minmax(150px,1fr)_auto_auto]"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                placeholder="Search listings..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9"
              />
            </div>
            <SearchableSelect
              options={statusOptions}
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              placeholder="All listing statuses"
            />
            <SearchableSelect
              options={typeOptions}
              value={listingType}
              onChange={(value) => {
                setListingType(value);
                setPage(1);
              }}
              placeholder="All listing types"
            />
            <SearchableSelect
              options={estateOptions}
              value={estateId}
              onChange={(value) => {
                setEstateId(value);
                setPage(1);
              }}
              placeholder="All estates"
            />
            <Button type="submit">Search</Button>
            <Button type="button" variant="outline" onClick={resetFilters}>
              Reset
            </Button>
          </form>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <LayoutGrid className="h-4 w-4" />
              {data?.meta.total ?? 0} listings
            </p>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={featuredOnly}
                onChange={(e) => {
                  setFeaturedOnly(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-slate-300"
              />
              Featured only
            </label>
          </div>
        </CardBody>
      </Card>

      {isLoading && (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">Loading listings...</p>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {getErrorMessage(error)}
        </div>
      )}

      {!isLoading && !error && (data?.data.length ?? 0) > 0 && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {data?.data.map((listing) => (
              <PropertyListingCard key={listing.id} listing={listing} />
            ))}
          </div>
          {data?.meta ? (
            <div className="mt-6">
              <Pagination
                page={data.meta.page}
                totalPages={data.meta.totalPages}
                total={data.meta.total}
                pageSize={limit}
                onPageChange={setPage}
              />
            </div>
          ) : null}
        </>
      )}

      {!isLoading &&
        !error &&
        data?.data.length === 0 &&
        !search &&
        !status &&
        !listingType &&
        !estateId &&
        !featuredOnly && (
          <Card>
            <CardBody className="flex flex-col items-center py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/40">
                <Megaphone className="h-7 w-7" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                No marketing listings yet
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                Create a listing advertisement from an existing property. A
                property can have multiple listings over time — for rent, sale,
                or re-listing after a tenant moves out.
              </p>
              <Link href="/dashboard/properties/listings/new" className="mt-4">
                <Button>
                  <Plus className="h-4 w-4" />
                  Create listing
                </Button>
              </Link>
            </CardBody>
          </Card>
        )}

      {!isLoading &&
        !error &&
        data?.data.length === 0 &&
        (search || status || listingType || estateId || featuredOnly) && (
          <Card>
            <CardBody className="py-12 text-center text-sm text-slate-500">
              No listings match your filters.
            </CardBody>
          </Card>
        )}
    </PropertyListingsAddonGate>
  );
}
