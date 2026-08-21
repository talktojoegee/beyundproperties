'use client';

import {
  useBuildingUnits,
  useLeases,
  useProperties,
  useProperty,
} from '@saas/hooks';
import {
  Badge,
  Card,
  CardBody,
  EmptyRow,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  StatCard,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { DoorOpen, Home } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { formatLeaseAmount } from './tenancy-shared';

export function TenancyVacantUnitsPanel() {
  const [propertyId, setPropertyId] = useState('');
  const [buildingId, setBuildingId] = useState('');
  const [propertiesPage, setPropertiesPage] = useState(1);
  const propertiesLimit = 20;

  const { data: properties, isLoading: propertiesLoading } = useProperties({
    page: propertiesPage,
    limit: propertiesLimit,
  });
  const { data: activeLeases, isLoading: leasesLoading } = useLeases({
    page: 1,
    limit: 1,
    status: 'active',
  });
  const { data: property, isLoading: propertyLoading } =
    useProperty(propertyId);
  const { data: units, isLoading: unitsLoading } = useBuildingUnits(
    buildingId,
    Boolean(buildingId),
  );

  const totalUnits = useMemo(
    () => properties?.data.reduce((sum, item) => sum + item.unitCount, 0) ?? 0,
    [properties?.data],
  );
  const occupiedUnits = activeLeases?.meta.total ?? 0;
  const vacantEstimate = Math.max(totalUnits - occupiedUnits, 0);
  const propertiesTotalPages = properties?.meta.totalPages ?? 1;

  const vacantUnits = (units ?? []).filter((unit) => unit.status === 'vacant');
  const isLoading =
    propertiesLoading || leasesLoading || propertyLoading || unitsLoading;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total units"
          value={propertiesLoading ? '…' : String(totalUnits)}
          icon={<Home className="h-5 w-5" />}
        />
        <StatCard
          label="Occupied"
          value={leasesLoading ? '…' : String(occupiedUnits)}
          icon={<DoorOpen className="h-5 w-5" />}
        />
        <StatCard
          label="Est. vacant"
          value={
            propertiesLoading || leasesLoading ? '…' : String(vacantEstimate)
          }
          icon={<DoorOpen className="h-5 w-5" />}
        />
      </div>

      {properties?.meta && properties.meta.total > propertiesLimit ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Unit totals above reflect the current properties page (
          {properties.data.length} of {properties.meta.total}). Browse pages
          below to include more properties in the estimate.
        </p>
      ) : null}

      <Card>
        <CardBody className="border-b border-slate-200/80 dark:border-slate-700/80">
          <div className="grid gap-4 sm:grid-cols-2">
            <SearchableSelect
              label="Property"
              value={propertyId}
              onChange={(value) => {
                setPropertyId(value);
                setBuildingId('');
              }}
              options={[
                { value: '', label: 'All properties' },
                ...(properties?.data ?? []).map((item) => ({
                  value: item.id,
                  label: `${item.name} (${item.unitCount} units)`,
                })),
              ]}
            />
            <SearchableSelect
              label="Building"
              value={buildingId}
              onChange={setBuildingId}
              options={[
                { value: '', label: 'Select building' },
                ...(property?.buildings ?? []).map((building) => ({
                  value: building.id,
                  label: building.name,
                })),
              ]}
            />
          </div>
          {propertiesTotalPages > 1 ? (
            <div className="mt-3">
              <Pagination
                page={propertiesPage}
                totalPages={propertiesTotalPages}
                total={properties?.meta.total ?? 0}
                pageSize={propertiesLimit}
                onPageChange={setPropertiesPage}
              />
            </div>
          ) : null}
        </CardBody>

        <CardBody className="p-0">
          {!propertyId || !buildingId ? (
            <div className="px-6 py-8 text-sm text-slate-500 dark:text-slate-400">
              Select a property and building to browse vacant units. Add units
              from{' '}
              <Link
                href="/dashboard/properties/manage"
                className="font-medium text-brand-600 hover:underline"
              >
                Manage Properties
              </Link>{' '}
              if none are listed yet.
            </div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Unit</Th>
                  <Th>Floor</Th>
                  <Th>Bedrooms</Th>
                  <Th>List rent</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={6} message="Loading units…" />
                ) : !vacantUnits.length ? (
                  <EmptyRow
                    colSpan={6}
                    message="No vacant units in this building."
                  />
                ) : (
                  vacantUnits.map((unit, index) => (
                    <tr key={unit.id}>
                      <SerialTd
                        index={index}
                        page={1}
                        pageSize={vacantUnits.length}
                      />
                      <Td className="font-medium">{unit.unitNumber}</Td>
                      <Td>{unit.floor ?? '—'}</Td>
                      <Td>{unit.bedrooms ?? '—'}</Td>
                      <Td>{formatLeaseAmount(unit.rentAmount)}</Td>
                      <Td>
                        <Badge tone="gray" className="capitalize">
                          {unit.status}
                        </Badge>
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          )}
        </CardBody>
      </Card>

      {!propertyId ? (
        <Card>
          <CardBody className="p-0">
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Property</Th>
                  <Th>Units</Th>
                  <Th>City</Th>
                </tr>
              </thead>
              <tbody>
                {propertiesLoading ? (
                  <EmptyRow colSpan={4} message="Loading properties…" />
                ) : !properties?.data.length ? (
                  <EmptyRow
                    colSpan={4}
                    message="No properties with units yet."
                  />
                ) : (
                  properties.data.map((item, index) => (
                    <tr key={item.id}>
                      <SerialTd
                        index={index}
                        page={propertiesPage}
                        pageSize={propertiesLimit}
                      />
                      <Td>
                        <Link
                          href={`/dashboard/properties/${item.id}`}
                          className="font-medium text-slate-900 hover:underline dark:text-slate-100"
                        >
                          {item.name}
                        </Link>
                      </Td>
                      <Td>{item.unitCount}</Td>
                      <Td>{item.city ?? '—'}</Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </CardBody>
          {propertiesTotalPages > 1 ? (
            <CardBody className="border-t border-slate-200/80 py-3 dark:border-slate-700/80">
              <Pagination
                page={propertiesPage}
                totalPages={propertiesTotalPages}
                total={properties?.meta.total ?? 0}
                pageSize={propertiesLimit}
                onPageChange={setPropertiesPage}
              />
            </CardBody>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
