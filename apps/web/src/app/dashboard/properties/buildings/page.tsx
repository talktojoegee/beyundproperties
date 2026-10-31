'use client';

import {
  useBuildingsInventory,
  useCreateBuilding,
  useProperties,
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
import { Building2, Eye, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useMemo, useState } from 'react';
import { PropertiesAddonGate } from '../../../../components/properties/properties-addon-gate';
import {
  buildingHref,
  ENTITY_NAME_LINK_CLASS,
  propertyHref,
} from '../../../../lib/property-utils';

export default function ManageBuildingsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [propertyId, setPropertyId] = useState('');
  const [name, setName] = useState('');
  const [floors, setFloors] = useState('');
  const [yearBuilt, setYearBuilt] = useState('');
  const limit = 20;

  const { data, isLoading, error } = useBuildingsInventory({
    page,
    limit,
    search: search || undefined,
  });
  const { data: properties } = useProperties({ page: 1, limit: 100 });
  const createBuilding = useCreateBuilding();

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
      description="Review buildings across your portfolio and open a building to see its units."
      action={
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Add building
        </Button>
      }
    >
      <Card className="mb-6">
        <CardBody>
          <form
            onSubmit={applySearch}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                placeholder="Search by building, property, or code..."
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                className="pl-9"
              />
            </div>
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>
        </CardBody>
      </Card>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error instanceof ApiError
            ? error.message
            : 'Failed to load buildings.'}
        </div>
      ) : null}

      {isLoading ? (
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Loading buildings…</p>
          </CardBody>
        </Card>
      ) : data && (data.data.length > 0 || search) ? (
        <Card>
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Building</Th>
                <Th>Property</Th>
                <Th>Floors</Th>
                <Th>Units</Th>
                <Th className="w-20">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {data.data.length === 0 ? (
                <EmptyRow
                  colSpan={6}
                  message="No buildings match your search."
                />
              ) : (
                data.data.map((building, index) => (
                  <tr
                    key={building.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <SerialTd page={page} pageSize={limit} index={index} />
                    <Td>
                      <Link
                        href={buildingHref(building.id)}
                        className={ENTITY_NAME_LINK_CLASS}
                      >
                        {building.name}
                      </Link>
                    </Td>
                    <Td>
                      <Link
                        href={propertyHref({
                          id: building.propertyId,
                          slug: building.propertySlug,
                        })}
                        className={ENTITY_NAME_LINK_CLASS}
                      >
                        {building.propertyName}
                        {building.propertyCode ? (
                          <span className="ml-2 text-xs font-normal text-slate-500 no-underline">
                            {building.propertyCode}
                          </span>
                        ) : null}
                      </Link>
                    </Td>
                    <Td>{building.floors ?? '—'}</Td>
                    <Td>{building.unitCount}</Td>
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
      ) : (
        <Card>
          <CardBody className="flex flex-col items-center py-12 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/40">
              <Building2 className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              No buildings yet
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Add a building to a property so you can create units and leases.
            </p>
            <Button className="mt-4" onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4" />
              Add building
            </Button>
          </CardBody>
        </Card>
      )}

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
