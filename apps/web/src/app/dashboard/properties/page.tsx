'use client';

import { PROPERTY_TYPE_OPTIONS } from '../../../lib/property-constants';
import { useProperties, usePropertyStatusOptions } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Building2, Eye, Pencil, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  getStatusBadgeTone,
  getStatusLabel,
} from '../../../lib/property-utils';

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof TypeError) {
    return 'Cannot reach the API server. Start it with `pnpm dev:api` on port 3000.';
  }
  return 'Failed to load properties. Check your permissions and tenant context.';
}

function getTypeLabel(type: string | null): string {
  if (!type) {
    return '—';
  }
  return (
    PROPERTY_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type
  );
}

export default function PropertiesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data: tenantStatuses } = usePropertyStatusOptions();
  const { data, isLoading, error } = useProperties({
    page,
    limit,
    search: search || undefined,
    status: status || undefined,
    type: type || undefined,
  });

  const typeOptions = useMemo(
    () => [{ value: '', label: 'All types' }, ...PROPERTY_TYPE_OPTIONS],
    [],
  );

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All statuses' },
      ...(tenantStatuses ?? []).map((item) => ({
        value: item.slug,
        label: item.label,
      })),
    ],
    [tenantStatuses],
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
    setType('');
    setPage(1);
  }

  const totalPages = data?.meta.totalPages ?? 1;

  return (
    <>
      <PageHeader
        title="Properties"
        description="Manage buildings, units, and property details in your portfolio."
        action={
          <Link href="/dashboard/properties/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add property
            </Button>
          </Link>
        }
      />

      <Card className="mb-6">
        <CardBody>
          <form
            onSubmit={applyFilters}
            className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(160px,1fr)_minmax(160px,1fr)_auto_auto]"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                placeholder="Search by code, title, city, or address..."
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
              placeholder="All statuses"
            />
            <SearchableSelect
              options={typeOptions}
              value={type}
              onChange={(value) => {
                setType(value);
                setPage(1);
              }}
              placeholder="All types"
            />
            <Button type="submit">Search</Button>
            <Button type="button" variant="outline" onClick={resetFilters}>
              Reset
            </Button>
          </form>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            {data?.meta.total ?? 0} properties in your portfolio
          </p>
        </CardBody>
      </Card>

      {isLoading && (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">Loading properties...</p>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {getErrorMessage(error)}
        </div>
      )}

      {!isLoading &&
        !error &&
        data &&
        (data.data.length > 0 || search || status || type) && (
          <Card>
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Code</Th>
                  <Th>Title</Th>
                  <Th>Type</Th>
                  <Th>Location</Th>
                  <Th>Price</Th>
                  <Th>Bedrooms</Th>
                  <Th>Status</Th>
                  <Th className="w-28">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {data.data.length === 0 ? (
                  <EmptyRow colSpan={9} message="No properties found." />
                ) : (
                  data.data.map((property, index) => (
                    <tr
                      key={property.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <SerialTd page={page} pageSize={limit} index={index} />
                      <Td>
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {property.propertyCode ?? '—'}
                        </span>
                      </Td>
                      <Td>
                        <div className="max-w-xs">
                          <Link
                            href={`/dashboard/properties/${property.id}`}
                            className="font-medium text-slate-900 hover:text-brand-600 dark:text-slate-100 dark:hover:text-brand-400"
                          >
                            {property.name}
                          </Link>
                          {property.description && (
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {property.description}
                            </p>
                          )}
                        </div>
                      </Td>
                      <Td>{getTypeLabel(property.type)}</Td>
                      <Td>
                        <div>
                          {[property.city, property.state]
                            .filter(Boolean)
                            .join(', ') || '—'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {property.country}
                        </div>
                      </Td>
                      <Td>
                        {property.listingPrice ? (
                          <CurrencyDisplay
                            amount={property.listingPrice}
                            currency="NGN"
                            className="font-medium text-slate-900 dark:text-slate-100"
                          />
                        ) : (
                          '—'
                        )}
                        {property.rentalPrice && (
                          <div className="text-xs text-slate-500">
                            <CurrencyDisplay
                              amount={property.rentalPrice}
                              currency="NGN"
                            />
                            /mo
                          </div>
                        )}
                      </Td>
                      <Td>{property.bedrooms ?? '—'}</Td>
                      <Td>
                        <Badge
                          tone={getStatusBadgeTone(
                            tenantStatuses?.find(
                              (item) => item.slug === property.status,
                            )?.color,
                          )}
                        >
                          {getStatusLabel(property.status, tenantStatuses)}
                        </Badge>
                      </Td>
                      <Td>
                        <div className="flex gap-1">
                          <Link href={`/dashboard/properties/${property.id}`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2"
                              title="View"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link
                            href={`/dashboard/properties/${property.id}/edit`}
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>

            <Pagination
              page={page}
              totalPages={data.meta.totalPages}
              total={data.meta.total}
              pageSize={limit}
              onPageChange={setPage}
            />
          </Card>
        )}

      {!isLoading &&
        !error &&
        data?.data.length === 0 &&
        !search &&
        !status &&
        !type && (
          <Card className="mt-4">
            <CardBody className="flex flex-col items-center py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/40">
                <Building2 className="h-7 w-7" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                No properties yet
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                Add your first property to get started.
              </p>
              <Link href="/dashboard/properties/new" className="mt-4">
                <Button>
                  <Plus className="h-4 w-4" />
                  Add property
                </Button>
              </Link>
            </CardBody>
          </Card>
        )}
    </>
  );
}
