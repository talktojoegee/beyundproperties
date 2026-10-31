'use client';

import {
  PROPERTY_IMPORT_COLUMNS,
  PROPERTY_IMPORT_EXAMPLE,
} from '@saas/constants';
import {
  useBulkImportProperties,
  useProperties,
  usePropertyCategoryOptionsAll,
  usePropertyEstatesAll,
  usePropertyKindOptionsAll,
  usePropertyStatusOptions,
  usePropertyStatusStats,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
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
import {
  Building2,
  Eye,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { bulkImportPropertyRowSchema } from '@saas/validation';
import { BulkImportWizard } from '../../../../components/shared/bulk-import-wizard';
import {
  getStatusBadgeTone,
  getStatusLabel,
  propertyEditHref,
  propertyHref,
} from '../../../../lib/property-utils';
import { PropertiesAddonGate } from '../../../../components/properties/properties-addon-gate';
import { PropertyStatusStatCards } from '../../../../components/properties/property-status-stat-cards';

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof TypeError) {
    return 'Cannot reach the API server. Start it with `pnpm dev:api`.';
  }
  return 'Failed to load properties. Check your permissions and tenant context.';
}

function getLookupLabel(
  slug: string | null,
  options: Array<{ slug: string; label: string }> | undefined,
): string {
  if (!slug) {
    return '—';
  }
  return options?.find((option) => option.slug === slug)?.label ?? slug;
}

export default function ManagePropertiesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState('');
  const [category, setCategory] = useState('');
  const [estateId, setEstateId] = useState('');
  const [page, setPage] = useState(1);
  const [importOpen, setImportOpen] = useState(false);
  const limit = 20;

  const { data: tenantStatuses } = usePropertyStatusOptions();
  const { data: statusStats, isLoading: statsLoading } =
    usePropertyStatusStats();
  const { data: kindOptions } = usePropertyKindOptionsAll();
  const { data: categoryOptions } = usePropertyCategoryOptionsAll();
  const { data: estates } = usePropertyEstatesAll();
  const { data, isLoading, error } = useProperties({
    page,
    limit,
    search: search || undefined,
    status: status || undefined,
    kind: kind || undefined,
    category: category || undefined,
    estateId: estateId || undefined,
  });
  const bulkImport = useBulkImportProperties();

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

  const kindFilterOptions = useMemo(
    () => [
      { value: '', label: 'All types' },
      ...(kindOptions ?? []).map((item) => ({
        value: item.slug,
        label: item.label,
      })),
    ],
    [kindOptions],
  );

  const categoryFilterOptions = useMemo(
    () => [
      { value: '', label: 'All categories' },
      ...(categoryOptions ?? []).map((item) => ({
        value: item.slug,
        label: item.label,
      })),
    ],
    [categoryOptions],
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

  const hasActiveFilters =
    Boolean(search) ||
    Boolean(status) ||
    Boolean(kind) ||
    Boolean(category) ||
    Boolean(estateId);

  function applyFilters(event: React.FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput('');
    setSearch('');
    setStatus('');
    setKind('');
    setCategory('');
    setEstateId('');
    setPage(1);
  }

  return (
    <PropertiesAddonGate
      title="Manage Properties"
      description="Search, edit, and administer your property portfolio."
      action={
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setImportOpen(true)}
          >
            <Upload className="h-4 w-4" />
            Bulk upload
          </Button>
          <Link href="/dashboard/properties/listing">
            <Button variant="outline" size="sm">
              <LayoutGrid className="h-4 w-4" />
              Listing
            </Button>
          </Link>
          <Link href="/dashboard/properties/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add property
            </Button>
          </Link>
        </div>
      }
    >
      <PropertyStatusStatCards
        stats={statusStats}
        isLoading={statsLoading}
        activeStatus={status}
        onStatusChange={(nextStatus) => {
          setStatus(nextStatus);
          setPage(1);
        }}
      />

      <Card className="mb-6">
        <CardBody>
          <form
            onSubmit={applyFilters}
            className="grid gap-3 md:grid-cols-2 xl:grid-cols-4"
          >
            <div className="relative md:col-span-2 xl:col-span-4">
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
              options={kindFilterOptions}
              value={kind}
              onChange={(value) => {
                setKind(value);
                setPage(1);
              }}
              placeholder="All types"
            />
            <SearchableSelect
              options={categoryFilterOptions}
              value={category}
              onChange={(value) => {
                setCategory(value);
                setPage(1);
              }}
              placeholder="All categories"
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
            <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-4">
              <Button type="submit">Search</Button>
              <Button type="button" variant="outline" onClick={resetFilters}>
                Reset
              </Button>
            </div>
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
        (data.data.length > 0 || hasActiveFilters) && (
          <Card>
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Code</Th>
                  <Th>Title</Th>
                  <Th>Type</Th>
                  <Th>Category</Th>
                  <Th>Estate</Th>
                  <Th>Location</Th>
                  <Th>Price</Th>
                  <Th>Status</Th>
                  <Th className="w-28">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {data.data.length === 0 ? (
                  <EmptyRow colSpan={10} message="No properties found." />
                ) : (
                  data.data.map((property, index) => (
                    <tr
                      key={property.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <SerialTd page={page} pageSize={limit} index={index} />
                      <Td>
                        {property.propertyCode ? (
                          <Link
                            href={propertyHref(property)}
                            className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-brand-950/40 dark:hover:text-brand-300"
                          >
                            {property.propertyCode}
                          </Link>
                        ) : (
                          <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            —
                          </span>
                        )}
                      </Td>
                      <Td>
                        <div className="max-w-xs">
                          <Link
                            href={propertyHref(property)}
                            className="font-medium text-slate-900 hover:text-brand-600 dark:text-slate-100 dark:hover:text-brand-400"
                          >
                            {property.name}
                          </Link>
                        </div>
                      </Td>
                      <Td>{getLookupLabel(property.kind, kindOptions)}</Td>
                      <Td>
                        {getLookupLabel(property.category, categoryOptions)}
                      </Td>
                      <Td>
                        {property.estateId && property.estateName ? (
                          <Link
                            href={`/dashboard/properties/estates/${property.estateId}`}
                            className="text-brand-600 hover:underline"
                          >
                            {property.estateName}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </Td>
                      <Td>
                        <div>
                          {[property.city, property.state]
                            .filter(Boolean)
                            .join(', ') || '—'}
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
                      </Td>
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
                          <Link href={propertyHref(property)}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2"
                              title="View"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={propertyEditHref(property)}>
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

      {!isLoading && !error && data?.data.length === 0 && !hasActiveFilters && (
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
      <BulkImportWizard
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk upload properties"
        description="Upload a CSV, review and align each row, then import only approved records."
        templateFilename="properties-import-template.csv"
        columns={PROPERTY_IMPORT_COLUMNS}
        exampleRow={PROPERTY_IMPORT_EXAMPLE}
        rowSchema={bulkImportPropertyRowSchema}
        busy={bulkImport.isPending}
        onImport={async (rows) => bulkImport.mutateAsync({ rows })}
      />
    </PropertiesAddonGate>
  );
}
