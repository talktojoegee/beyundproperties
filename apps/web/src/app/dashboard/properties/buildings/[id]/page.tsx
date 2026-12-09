'use client';

import { useBuilding, useCreateUnit, useUnitsInventory } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  EmptyRow,
  Input,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatCurrency,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { CreateUnitInput } from '@saas/validation';
import { ArrowLeft, Plus } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { PropertiesAddonGate } from '../../../../../components/properties/properties-addon-gate';
import {
  ENTITY_NAME_LINK_CLASS,
  propertyHref,
  propertyUnitHref,
  tenantProfileHref,
} from '../../../../../lib/property-utils';

function unitStatusTone(status: string): 'gray' | 'green' | 'amber' {
  switch (status) {
    case 'vacant':
      return 'green';
    case 'maintenance':
      return 'amber';
    default:
      return 'gray';
  }
}

export default function BuildingDetailPage() {
  const params = useParams<{ id: string }>();
  const buildingId = params.id;
  const { data: building, isLoading, error } = useBuilding(buildingId);
  const [page, setPage] = useState(1);
  const limit = 20;
  const { data: unitsPage, isLoading: unitsLoading } = useUnitsInventory(
    {
      buildingId,
      page,
      limit,
    },
    Boolean(buildingId),
  );
  const createUnit = useCreateUnit();
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [unitNumber, setUnitNumber] = useState('');
  const [floor, setFloor] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [rentAmount, setRentAmount] = useState('');

  async function handleAddUnit(event: FormEvent) {
    event.preventDefault();
    if (!building) {
      return;
    }

    const input: CreateUnitInput = {
      unitNumber: unitNumber.trim(),
      status: 'vacant',
      ...(floor ? { floor: Number(floor) } : {}),
      ...(bedrooms ? { bedrooms: Number(bedrooms) } : {}),
      ...(rentAmount ? { rentAmount: Number(rentAmount) } : {}),
    };

    try {
      await createUnit.mutateAsync({
        propertyId: building.propertyId,
        buildingId: building.id,
        input,
      });
      notifyTransactionSuccess('Unit added');
      setDialogOpen(false);
      setUnitNumber('');
      setFloor('');
      setBedrooms('');
      setRentAmount('');
    } catch (submitError) {
      notifyTransactionError(
        'Could not add unit',
        submitError instanceof Error ? submitError.message : undefined,
      );
    }
  }

  return (
    <PropertiesAddonGate
      title={building?.name ?? 'Building'}
      description={
        building
          ? `${building.propertyName}${
              building.propertyCode ? ` · ${building.propertyCode}` : ''
            }`
          : 'Building details and units'
      }
      action={
        <Link href="/dashboard/properties/buildings">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to buildings
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Loading building…</p>
          </CardBody>
        </Card>
      ) : error || !building ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error instanceof ApiError ? error.message : 'Building not found.'}
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardBody className="grid gap-4 sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Property
                </p>
                <Link
                  href={propertyHref({
                    id: building.propertyId,
                    slug: building.propertySlug,
                  })}
                  className={`mt-1 block ${ENTITY_NAME_LINK_CLASS}`}
                >
                  {building.propertyName}
                </Link>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Code
                </p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {building.propertyCode ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Floors
                </p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {building.floors ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Year built
                </p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {building.yearBuilt ?? '—'}
                </p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Units"
              action={
                <Button size="sm" onClick={() => setDialogOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add unit
                </Button>
              }
            />
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Unit</Th>
                  <Th>Floor</Th>
                  <Th>Bedrooms</Th>
                  <Th>Monthly rent</Th>
                  <Th>Status</Th>
                  <Th>Tenant</Th>
                </tr>
              </thead>
              <tbody>
                {unitsLoading ? (
                  <EmptyRow colSpan={7} message="Loading units…" />
                ) : !unitsPage?.data.length ? (
                  <EmptyRow
                    colSpan={7}
                    message="No units yet. Add a unit to make this building available for leasing."
                  />
                ) : (
                  unitsPage.data.map((unit, index) => {
                    const unitHref = propertyUnitHref(
                      {
                        id: building.propertyId,
                        slug: building.propertySlug,
                      },
                      unit.id,
                    );
                    return (
                      <tr
                        key={unit.id}
                        className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                        onClick={() => router.push(unitHref)}
                      >
                        <SerialTd index={index} page={page} pageSize={limit} />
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
            {unitsPage?.meta ? (
              <Pagination
                page={unitsPage.meta.page}
                totalPages={unitsPage.meta.totalPages}
                total={unitsPage.meta.total}
                pageSize={limit}
                onPageChange={setPage}
              />
            ) : null}
          </Card>
        </div>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Add unit"
        description={
          building
            ? `Add a rentable unit to ${building.name}.`
            : 'Add a rentable unit.'
        }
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
              disabled={createUnit.isPending || !unitNumber.trim()}
            >
              {createUnit.isPending ? 'Saving…' : 'Add unit'}
            </Button>
          </div>
        </form>
      </Dialog>
    </PropertiesAddonGate>
  );
}
