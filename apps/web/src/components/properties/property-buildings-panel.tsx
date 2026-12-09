'use client';

import {
  useBuildingUnits,
  useCreateBuilding,
  useCreateUnit,
} from '@saas/hooks';
import type { PropertyDetailDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  cn,
  Dialog,
  EmptyRow,
  Input,
  Table,
  Td,
  Th,
  formatCurrency,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { CreateBuildingInput, CreateUnitInput } from '@saas/validation';
import { Building2, ChevronDown, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import {
  buildingHref,
  ENTITY_NAME_LINK_CLASS,
  propertyUnitHref,
  tenantProfileHref,
} from '../../lib/property-utils';

type BuildingSummary = PropertyDetailDto['buildings'][number];

function unitStatusTone(status: string): 'gray' | 'green' | 'amber' | 'red' {
  switch (status) {
    case 'vacant':
      return 'green';
    case 'occupied':
      return 'gray';
    case 'maintenance':
      return 'amber';
    default:
      return 'gray';
  }
}

function BuildingUnitsSection({
  propertyId,
  propertySlug,
  building,
  defaultOpen,
}: {
  propertyId: string;
  propertySlug?: string | null;
  building: BuildingSummary;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [unitDialogOpen, setUnitDialogOpen] = useState(false);
  const [unitNumber, setUnitNumber] = useState('');
  const [floor, setFloor] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [rentAmount, setRentAmount] = useState('');

  const { data: unitsPage, isLoading } = useBuildingUnits(building.id, open);
  const units = unitsPage?.data;
  const createUnit = useCreateUnit();
  const router = useRouter();

  async function handleAddUnit(event: FormEvent) {
    event.preventDefault();

    const input: CreateUnitInput = {
      unitNumber: unitNumber.trim(),
      status: 'vacant',
      ...(floor ? { floor: Number(floor) } : {}),
      ...(bedrooms ? { bedrooms: Number(bedrooms) } : {}),
      ...(rentAmount ? { rentAmount: Number(rentAmount) } : {}),
    };

    try {
      await createUnit.mutateAsync({
        propertyId,
        buildingId: building.id,
        input,
      });
      notifyTransactionSuccess('Unit added');
      setUnitDialogOpen(false);
      setUnitNumber('');
      setFloor('');
      setBedrooms('');
      setRentAmount('');
    } catch (error) {
      notifyTransactionError(
        'Could not add unit',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  return (
    <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/80">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            aria-expanded={open}
            aria-label={
              open ? `Collapse ${building.name}` : `Expand ${building.name}`
            }
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronDown
              className={cn(
                'h-4 w-4 transition-transform',
                open ? 'rotate-0' : '-rotate-90',
              )}
            />
          </button>
          <div className="min-w-0">
            <Link
              href={buildingHref(building.id)}
              className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400"
            >
              {building.name}
            </Link>
            <button
              type="button"
              className="mt-0.5 block text-left text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              onClick={() => setOpen((value) => !value)}
            >
              {building.unitCount === 1
                ? '1 unit'
                : `${building.unitCount} units`}
              {building.floors ? ` · ${building.floors} floors` : ''}
            </button>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setUnitDialogOpen(true)}
        >
          <Plus className="h-4 w-4" />
          Add unit
        </Button>
      </div>

      {open ? (
        <div className="border-t border-slate-200/80 dark:border-slate-700/80">
          <Table>
            <thead>
              <tr>
                <Th>Unit</Th>
                <Th>Floor</Th>
                <Th>Bedrooms</Th>
                <Th>Monthly rent</Th>
                <Th>Status</Th>
                <Th>Tenant</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={6} message="Loading units…" />
              ) : !units?.length ? (
                <EmptyRow
                  colSpan={6}
                  message="No units yet. Add a unit to make this building available for leasing."
                />
              ) : (
                units.map((unit) => {
                  const unitHref = propertyUnitHref(
                    { id: propertyId, slug: propertySlug },
                    unit.id,
                  );
                  return (
                    <tr
                      key={unit.id}
                      className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      onClick={() => router.push(unitHref)}
                    >
                      <Td className="font-medium">
                        <Link
                          href={unitHref}
                          className={ENTITY_NAME_LINK_CLASS}
                          onClick={(event) => event.stopPropagation()}
                        >
                          {unit.unitNumber}
                        </Link>
                      </Td>
                      <Td>{unit.floor ?? '—'}</Td>
                      <Td>{unit.bedrooms ?? '—'}</Td>
                      <Td>
                        {unit.rentAmount
                          ? formatCurrency(Number(unit.rentAmount))
                          : '—'}
                      </Td>
                      <Td>
                        <Badge
                          tone={unitStatusTone(unit.status)}
                          className="capitalize"
                        >
                          {unit.status}
                        </Badge>
                      </Td>
                      <Td>
                        {unit.currentLease ? (
                          <Link
                            href={tenantProfileHref(
                              unit.currentLease.residentId,
                            )}
                            className={ENTITY_NAME_LINK_CLASS}
                            onClick={(event) => event.stopPropagation()}
                          >
                            {unit.currentLease.residentName}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
        </div>
      ) : null}

      <Dialog
        open={unitDialogOpen}
        onClose={() => setUnitDialogOpen(false)}
        title="Add unit"
        description={`Add a rentable unit to ${building.name}.`}
      >
        <form onSubmit={handleAddUnit} className="space-y-4">
          <Input
            label="Unit number / name"
            placeholder="e.g. Flat 2A, Shop 1"
            value={unitNumber}
            onChange={(event) => setUnitNumber(event.target.value)}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Floor"
              type="number"
              value={floor}
              onChange={(event) => setFloor(event.target.value)}
            />
            <Input
              label="Bedrooms"
              type="number"
              min={0}
              value={bedrooms}
              onChange={(event) => setBedrooms(event.target.value)}
            />
          </div>
          <Input
            label="Monthly rent (₦)"
            type="number"
            min={0}
            step="0.01"
            value={rentAmount}
            onChange={(event) => setRentAmount(event.target.value)}
          />
          <p className="text-xs text-slate-500">
            New units are created as <strong>vacant</strong> so they appear in
            lease creation.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setUnitDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createUnit.isPending || !unitNumber.trim()}
            >
              {createUnit.isPending ? 'Saving…' : 'Add unit'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

export function PropertyBuildingsPanel({
  propertyId,
  propertySlug,
  buildings,
}: {
  propertyId: string;
  propertySlug?: string | null;
  buildings: BuildingSummary[];
}) {
  const [buildingDialogOpen, setBuildingDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [floors, setFloors] = useState('');
  const [yearBuilt, setYearBuilt] = useState('');

  const createBuilding = useCreateBuilding();

  async function handleAddBuilding(event: FormEvent) {
    event.preventDefault();

    const input: CreateBuildingInput = {
      name: name.trim(),
      ...(floors ? { floors: Number(floors) } : {}),
      ...(yearBuilt ? { yearBuilt: Number(yearBuilt) } : {}),
    };

    try {
      await createBuilding.mutateAsync({ propertyId, input });
      notifyTransactionSuccess('Building added');
      setBuildingDialogOpen(false);
      setName('');
      setFloors('');
      setYearBuilt('');
    } catch (error) {
      notifyTransactionError(
        'Could not add building',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  return (
    <>
      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-brand-600" />
              Buildings & units
            </span>
          }
          action={
            <Button size="sm" onClick={() => setBuildingDialogOpen(true)}>
              <Plus className="h-4 w-4" />
              Add building
            </Button>
          }
        />
        <CardBody className="space-y-4">
          {buildings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-6 py-10 text-center dark:border-slate-700">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No buildings yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Add a building, then add units inside it. Vacant units can be
                assigned to tenants when creating a lease.
              </p>
              <Button
                className="mt-4"
                onClick={() => setBuildingDialogOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Add first building
              </Button>
            </div>
          ) : (
            buildings.map((building, index) => (
              <BuildingUnitsSection
                key={building.id}
                propertyId={propertyId}
                propertySlug={propertySlug}
                building={building}
                defaultOpen={index === 0}
              />
            ))
          )}
        </CardBody>
      </Card>

      <Dialog
        open={buildingDialogOpen}
        onClose={() => setBuildingDialogOpen(false)}
        title="Add building"
        description="A property can have one or more buildings (blocks, wings, shops, etc.)."
      >
        <form onSubmit={handleAddBuilding} className="space-y-4">
          <Input
            label="Building name"
            placeholder="e.g. Block A, Main house, Shop wing"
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
              onClick={() => setBuildingDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createBuilding.isPending || !name.trim()}
            >
              {createBuilding.isPending ? 'Saving…' : 'Add building'}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
