'use client';

import {
  ADDON_SLUGS,
  PROPERTY_IMPORT_COLUMNS,
  PROPERTY_IMPORT_EXAMPLE,
} from '@saas/constants';
import {
  useBulkImportProperties,
  useProperties,
  usePropertyCategoryOptionsAll,
  useAddonAccess,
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
  Pagination,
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
  MapPin,
  Pencil,
  Plus,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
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
import {
  ManagePropertyCard,
  ManagePropertyCardSkeleton,
} from '../../../../components/properties/manage-property-card';
import {
  ManagePropertiesToolbar,
  type ManagePropertiesView,
} from '../../../../components/properties/manage-properties-toolbar';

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

const VIEW_STORAGE_KEY = 'saas-properties-manage-view';

export default function ManagePropertiesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState('');
  const [category, setCategory] = useState('');
  const [estateId, setEstateId] = useState('');
  const [page, setPage] = useState(1);
  const [importOpen, setImportOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<ManagePropertiesView>('grid');
  const limit = 20;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === 'grid' || saved === 'table') {
        setView(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  function changeView(next: ManagePropertiesView) {
    setView(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  const { data: tenantStatuses } = usePropertyStatusOptions();
  const { data: statusStats, isLoading: statsLoading } =
    usePropertyStatusStats();
  const { data: kindOptions } = usePropertyKindOptionsAll();
  const { data: categoryOptions } = usePropertyCategoryOptionsAll();
  const { hasAccess: hasEstatesAddon } = useAddonAccess(ADDON_SLUGS.ESTATES);
  const { data: estates } = usePropertyEstatesAll(hasEstatesAddon);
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

  const activeFilterCount = [status, kind, category, estateId, search].filter(
    Boolean,
  ).length;

  const hasActiveFilters = activeFilterCount > 0;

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

  function bumpPage() {
    setPage(1);
  }

  return (
    <PropertiesAddonGate
      title="Manage Properties"
      description="Your portfolio at a glance — filter, open, and update any listing."
      action={
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={() => setImportOpen(true)}
          >
            <Upload className="h-4 w-4" />
            Bulk upload
          </Button>
          <Link href="/dashboard/properties/listing">
            <Button variant="outline" size="sm" className="rounded-xl">
              <LayoutGrid className="h-4 w-4" />
              Listing
            </Button>
          </Link>
          <Link href="/dashboard/properties/new">
            <Button size="sm" className="rounded-xl shadow-sm">
              <Plus className="h-4 w-4" />
              Add property
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-5">
        <PropertyStatusStatCards
          stats={statusStats}
          isLoading={statsLoading}
          activeStatus={status}
          onStatusChange={(nextStatus) => {
            setStatus(nextStatus);
            setPage(1);
          }}
        />

        <ManagePropertiesToolbar
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          onSearchSubmit={applyFilters}
          filtersOpen={filtersOpen}
          onToggleFilters={() => setFiltersOpen((open) => !open)}
          activeFilterCount={activeFilterCount}
          statusOptions={statusOptions}
          kindOptions={kindFilterOptions}
          categoryOptions={categoryFilterOptions}
          estateOptions={estateOptions}
          status={status}
          kind={kind}
          category={category}
          estateId={estateId}
          onStatusChange={(value) => {
            setStatus(value);
            bumpPage();
          }}
          onKindChange={(value) => {
            setKind(value);
            bumpPage();
          }}
          onCategoryChange={(value) => {
            setCategory(value);
            bumpPage();
          }}
          onEstateChange={(value) => {
            setEstateId(value);
            bumpPage();
          }}
          onResetFilters={resetFilters}
          view={view}
          onViewChange={changeView}
          total={data?.meta.total ?? 0}
        />

        {isLoading && (
          <div
            className={
              view === 'grid'
                ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'
                : 'py-12 text-center'
            }
          >
            {view === 'grid' ? (
              Array.from({ length: 6 }).map((_, index) => (
                <ManagePropertyCardSkeleton key={index} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
                <p className="mt-3 text-sm text-slate-500">
                  Loading properties…
                </p>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/90 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            {getErrorMessage(error)}
          </div>
        )}

        {!isLoading &&
          !error &&
          data &&
          (data.data.length > 0 || hasActiveFilters) &&
          (view === 'grid' ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.data.length === 0 ? (
                  <p className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white/60 py-12 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-slate-900/40">
                    No properties match your filters.
                  </p>
                ) : (
                  data.data.map((property) => (
                    <ManagePropertyCard
                      key={property.id}
                      property={property}
                      statusOptions={tenantStatuses}
                      kindLabel={getLookupLabel(property.kind, kindOptions)}
                      categoryLabel={getLookupLabel(
                        property.category,
                        categoryOptions,
                      )}
                    />
                  ))
                )}
              </div>
              {data.data.length > 0 ? (
                <Card className="overflow-hidden rounded-2xl border-slate-200/80 dark:border-white/10">
                  <Pagination
                    page={page}
                    totalPages={data.meta.totalPages}
                    total={data.meta.total}
                    pageSize={limit}
                    onPageChange={setPage}
                  />
                </Card>
              ) : null}
            </>
          ) : (
            <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm dark:border-white/10">
              <Table>
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-800/40">
                    <SerialTh />
                    <Th>Property</Th>
                    <Th>Price</Th>
                    <Th>Status</Th>
                    <Th className="w-28">Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.length === 0 ? (
                    <EmptyRow colSpan={5} message="No properties found." />
                  ) : (
                    data.data.map((property, index) => {
                      const location =
                        [property.city, property.state]
                          .filter(Boolean)
                          .join(', ') || null;
                      const meta = [
                        getLookupLabel(property.kind, kindOptions),
                        getLookupLabel(property.category, categoryOptions),
                        property.estateName,
                      ]
                        .filter((value) => value && value !== '—')
                        .join(' · ');

                      return (
                        <tr
                          key={property.id}
                          className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                        >
                          <SerialTd
                            page={page}
                            pageSize={limit}
                            index={index}
                          />
                          <Td>
                            <div className="max-w-md space-y-1">
                              <Link
                                href={propertyHref(property)}
                                className="font-semibold text-slate-900 hover:text-brand-600 dark:text-slate-100 dark:hover:text-brand-400"
                              >
                                {property.name}
                              </Link>
                              {location ? (
                                <p className="flex items-center gap-1 text-sm text-slate-500">
                                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                                  {location}
                                </p>
                              ) : null}
                              {meta ? (
                                <p className="text-xs text-slate-400">{meta}</p>
                              ) : null}
                              {property.propertyCode ? (
                                <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {property.propertyCode}
                                </span>
                              ) : null}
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
                              <span className="text-slate-400">—</span>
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
                      );
                    })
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
          ))}

        {!isLoading &&
          !error &&
          data?.data.length === 0 &&
          !hasActiveFilters && (
            <Card className="rounded-2xl border-slate-200/80 dark:border-white/10">
              <CardBody className="flex flex-col items-center py-14 text-center">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  No properties yet
                </h3>
                <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                  Add your first property to start managing buildings, units,
                  and owners in one place.
                </p>
                <Link href="/dashboard/properties/new" className="mt-6">
                  <Button className="rounded-xl">
                    <Plus className="h-4 w-4" />
                    Add property
                  </Button>
                </Link>
              </CardBody>
            </Card>
          )}
      </div>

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
