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
import { Building2, Plus } from 'lucide-react';
import { FormEvent, useState } from 'react';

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
  building,
}: {
  propertyId: string;
  building: BuildingSummary;
}) {
  const [unitDialogOpen, setUnitDialogOpen] = useState(false);
  const [unitNumber, setUnitNumber] = useState('');
  const [floor, setFloor] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [rentAmount, setRentAmount] = useState('');

  const { data: units, isLoading } = useBuildingUnits(building.id);
  const createUnit = useCreateUnit();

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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3 dark:border-slate-700/80">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {building.name}
          </h3>
          <p className="text-xs text-slate-500">
            {building.unitCount === 1
              ? '1 unit'
              : `${building.unitCount} units`}
            {building.floors ? ` · ${building.floors} floors` : ''}
          </p>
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

      <Table>
        <thead>
          <tr>
            <Th>Unit</Th>
            <Th>Floor</Th>
            <Th>Bedrooms</Th>
            <Th>Monthly rent</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <EmptyRow colSpan={5} message="Loading units…" />
          ) : !units?.length ? (
            <EmptyRow
              colSpan={5}
              message="No units yet. Add a unit to make this building available for leasing."
            />
          ) : (
            units.map((unit) => (
              <tr key={unit.id}>
                <Td className="font-medium">{unit.unitNumber}</Td>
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
              </tr>
            ))
          )}
        </tbody>
      </Table>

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
  buildings,
}: {
  propertyId: string;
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
            buildings.map((building) => (
              <BuildingUnitsSection
                key={building.id}
                propertyId={propertyId}
                building={building}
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
