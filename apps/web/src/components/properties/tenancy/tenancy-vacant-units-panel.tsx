'use client';

import {
  useLeases,
  useProperties,
  useProperty,
  useUnitsInventory,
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
import {
  ENTITY_NAME_LINK_CLASS,
  propertyHref,
  propertyUnitHref,
} from '../../../lib/property-utils';

export function TenancyVacantUnitsPanel() {
  const [propertyId, setPropertyId] = useState('');
  const [buildingId, setBuildingId] = useState('');
  const [page, setPage] = useState(1);
  const [propertiesPage, setPropertiesPage] = useState(1);
  const limit = 20;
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
  const { data: vacant, isLoading: unitsLoading } = useUnitsInventory({
    page,
    limit,
    status: 'vacant',
    propertyId: propertyId || undefined,
    buildingId: buildingId || undefined,
  });

  const totalUnits = useMemo(
    () => properties?.data.reduce((sum, item) => sum + item.unitCount, 0) ?? 0,
    [properties?.data],
  );
  const occupiedUnits = activeLeases?.meta.total ?? 0;
  const vacantEstimate = Math.max(totalUnits - occupiedUnits, 0);
  const propertiesTotalPages = properties?.meta.totalPages ?? 1;
  const vacantRows = vacant?.data ?? [];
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
                setPage(1);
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
              onChange={(value) => {
                setBuildingId(value);
                setPage(1);
              }}
              options={[
                {
                  value: '',
                  label: propertyId
                    ? 'All buildings'
                    : 'Select a property first',
                },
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
                onPageChange={(nextPage) => {
                  setPropertiesPage(nextPage);
                  setPropertyId('');
                  setBuildingId('');
                  setPage(1);
                }}
              />
            </div>
          ) : null}
        </CardBody>

        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Unit</Th>
                <Th>Property</Th>
                <Th>Floor</Th>
                <Th>Bedrooms</Th>
                <Th>List rent</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading units…" />
              ) : !vacantRows.length ? (
                <EmptyRow
                  colSpan={7}
                  message="No vacant units match the current filters."
                />
              ) : (
                vacantRows.map((unit, index) => (
                  <tr key={unit.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td>
                      <Link
                        href={propertyUnitHref(
                          { id: unit.propertyId, slug: unit.propertySlug },
                          unit.id,
                        )}
                        className={ENTITY_NAME_LINK_CLASS}
                      >
                        {unit.unitNumber}
                      </Link>
                      <div className="text-xs font-normal text-slate-500">
                        {unit.buildingName}
                      </div>
                    </Td>
                    <Td>
                      <Link
                        href={propertyHref({
                          id: unit.propertyId,
                          slug: unit.propertySlug,
                        })}
                        className={ENTITY_NAME_LINK_CLASS}
                      >
                        {unit.propertyName}
                      </Link>
                    </Td>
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
        </CardBody>
        {vacant?.meta ? (
          <CardBody className="border-t border-slate-200/80 py-3 dark:border-slate-700/80">
            <Pagination
              page={vacant.meta.page}
              totalPages={vacant.meta.totalPages}
              total={vacant.meta.total}
              pageSize={limit}
              onPageChange={setPage}
            />
          </CardBody>
        ) : null}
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
                          href={propertyHref(item)}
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
          {properties?.meta ? (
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
