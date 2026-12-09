'use client';

import {
  useBuildingsInventory,
  useCreateBuilding,
  useProperties,
  useUnitStatusCounts,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Button,
  Card,
  CardBody,
  Dialog,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { CreateBuildingInput } from '@saas/validation';
import { Building2, Eye, MapPin, Plus } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { PropertiesAddonGate } from '../../../../components/properties/properties-addon-gate';
import { BuildingPortfolioStrip } from '../../../../components/properties/building-portfolio-strip';
import {
  ManageBuildingCard,
  ManageBuildingCardSkeleton,
} from '../../../../components/properties/manage-building-card';
import {
  ManageBuildingsToolbar,
  type ManageBuildingsView,
} from '../../../../components/properties/manage-buildings-toolbar';
import { buildingHref, propertyHref } from '../../../../lib/property-utils';

const VIEW_STORAGE_KEY = 'saas-buildings-manage-view';

export default function ManageBuildingsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [view, setView] = useState<ManageBuildingsView>('grid');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [propertyId, setPropertyId] = useState('');
  const [name, setName] = useState('');
  const [floors, setFloors] = useState('');
  const [yearBuilt, setYearBuilt] = useState('');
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

  function changeView(next: ManageBuildingsView) {
    setView(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  const { data: buildingTotals } = useBuildingsInventory({
    page: 1,
    limit: 1,
  });
  const { counts: unitCounts, isLoading: unitCountsLoading } =
    useUnitStatusCounts();
  const { data, isLoading, error } = useBuildingsInventory({
    page,
    limit,
    search: search || undefined,
  });
  const { data: properties } = useProperties({ page: 1, limit: 100 });
  const createBuilding = useCreateBuilding();

  const portfolioLoading = unitCountsLoading || !buildingTotals;
  const buildingCount = buildingTotals?.meta.total ?? 0;

  const propertyOptions = useMemo(
    () =>
      (properties?.data ?? []).map((property) => ({
        value: property.id,
        label: property.propertyCode
          ? `${property.name} (${property.propertyCode})`
          : property.name,
      })),
    [properties?.data],
  );

  const hasSearch = Boolean(search);

  function applySearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function handleAddBuilding(event: FormEvent) {
    event.preventDefault();
    if (!propertyId || !name.trim()) {
      return;
    }

    const input: CreateBuildingInput = {
      name: name.trim(),
      ...(floors ? { floors: Number(floors) } : {}),
      ...(yearBuilt ? { yearBuilt: Number(yearBuilt) } : {}),
    };

    try {
      await createBuilding.mutateAsync({ propertyId, input });
      notifyTransactionSuccess('Building added');
      setDialogOpen(false);
      setPropertyId('');
      setName('');
      setFloors('');
      setYearBuilt('');
    } catch (submitError) {
      notifyTransactionError(
        'Could not add building',
        submitError instanceof Error ? submitError.message : undefined,
      );
    }
  }

  return (
    <PropertiesAddonGate
      title="Manage Buildings"
      description="Structures across your properties — open a building to manage its units."
      action={
        <Button
          size="sm"
          className="rounded-xl shadow-sm"
          onClick={() => setDialogOpen(true)}
        >
          <Plus className="h-4 w-4" />
          Add building
        </Button>
      }
    >
      <div className="space-y-5">
        <BuildingPortfolioStrip
          buildingCount={buildingCount}
          unitCount={unitCounts.all}
          isLoading={portfolioLoading}
        />

        <ManageBuildingsToolbar
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          onSearchSubmit={applySearch}
          view={view}
          onViewChange={changeView}
          total={data?.meta.total ?? 0}
        />

        {error ? (
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/90 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error instanceof ApiError
              ? error.message
              : 'Failed to load buildings.'}
          </div>
        ) : null}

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
                <ManageBuildingCardSkeleton key={index} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
                <p className="mt-3 text-sm text-slate-500">
                  Loading buildings…
                </p>
              </div>
            )}
          </div>
        )}

        {!isLoading &&
          !error &&
          data &&
          (data.data.length > 0 || hasSearch) &&
          (view === 'grid' ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.data.length === 0 ? (
                  <p className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white/60 py-12 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-slate-900/40">
                    No buildings match your search.
                  </p>
                ) : (
                  data.data.map((building) => (
                    <ManageBuildingCard key={building.id} building={building} />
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
                    <Th>Building</Th>
                    <Th>Units</Th>
                    <Th className="w-20">Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.length === 0 ? (
                    <EmptyRow
                      colSpan={4}
                      message="No buildings match your search."
                    />
                  ) : (
                    data.data.map((building, index) => (
                      <tr
                        key={building.id}
                        className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                      >
                        <SerialTd page={page} pageSize={limit} index={index} />
                        <Td>
                          <div className="max-w-md space-y-1">
                            <Link
                              href={buildingHref(building.id)}
                              className="text-base font-semibold text-slate-900 hover:text-brand-600 dark:text-slate-100"
                            >
                              {building.name}
                            </Link>
                            <Link
                              href={propertyHref({
                                id: building.propertyId,
                                slug: building.propertySlug,
                              })}
                              className="flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"
                            >
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              {building.propertyName}
                              {building.propertyCode ? (
                                <span className="text-xs text-slate-400">
                                  · {building.propertyCode}
                                </span>
                              ) : null}
                            </Link>
                            {building.floors != null || building.yearBuilt ? (
                              <p className="text-xs text-slate-400">
                                {building.floors != null
                                  ? `${building.floors} floors`
                                  : null}
                                {building.floors != null && building.yearBuilt
                                  ? ' · '
                                  : null}
                                {building.yearBuilt
                                  ? `Built ${building.yearBuilt}`
                                  : null}
                              </p>
                            ) : null}
                          </div>
                        </Td>
                        <Td>
                          <span className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
                            {building.unitCount}
                          </span>
                        </Td>
                        <Td>
                          <Link href={buildingHref(building.id)}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2"
                              aria-label={`View ${building.name}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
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
          ))}

        {!isLoading && !error && data?.data.length === 0 && !hasSearch && (
          <Card className="rounded-2xl border-slate-200/80 dark:border-white/10">
            <CardBody className="flex flex-col items-center py-14 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/40">
                <Building2 className="h-7 w-7" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                No buildings yet
              </h3>
              <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                Add a building to a property so you can create units and leases.
              </p>
              <Button
                className="mt-6 rounded-xl"
                onClick={() => setDialogOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Add building
              </Button>
            </CardBody>
          </Card>
        )}
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Add building"
        description="Choose a property and name the building."
      >
        <form onSubmit={handleAddBuilding} className="space-y-4">
          <SearchableSelect
            label="Property"
            options={propertyOptions}
            value={propertyId}
            onChange={setPropertyId}
            placeholder="Select a property"
            emptyMessage="Add a property first"
          />
          <Input
            label="Building name"
            placeholder="e.g. Block A"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Floors"
              type="number"
              min={1}
              value={floors}
              onChange={(event) => setFloors(event.target.value)}
            />
            <Input
              label="Year built"
              type="number"
              min={1800}
              max={2100}
              value={yearBuilt}
              onChange={(event) => setYearBuilt(event.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createBuilding.isPending || !propertyId || !name.trim()}
            >
              {createBuilding.isPending ? 'Saving…' : 'Add building'}
            </Button>
          </div>
        </form>
      </Dialog>
    </PropertiesAddonGate>
  );
}
