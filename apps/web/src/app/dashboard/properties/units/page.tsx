'use client';

import { useUnitsInventory } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatCurrency,
} from '@saas/ui';
import { Eye, KeyRound, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { PropertiesAddonGate } from '../../../../components/properties/properties-addon-gate';
import {
  buildingHref,
  ENTITY_NAME_LINK_CLASS,
  propertyHref,
  propertyUnitHref,
  tenantProfileHref,
} from '../../../../lib/property-utils';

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

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'vacant', label: 'Vacant' },
  { value: 'occupied', label: 'Occupied' },
  { value: 'maintenance', label: 'Maintenance' },
];

export default function ManageUnitsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading, error } = useUnitsInventory({
    page,
    limit,
    search: search || undefined,
    status: status || undefined,
  });

  const hasFilters = Boolean(search) || Boolean(status);

  function applySearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <PropertiesAddonGate
      title="Manage Units"
      description="Search units across every building and open one to view or edit its details."
      action={
        <Link href="/dashboard/properties/buildings">
          <Button variant="outline" size="sm">
            <Plus className="h-4 w-4" />
            Add from a building
          </Button>
        </Link>
      }
    >
      <Card className="mb-6">
        <CardBody>
          <form
            onSubmit={applySearch}
            className="grid gap-3 md:grid-cols-[1fr_16rem_auto]"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                placeholder="Search by unit, building, property, or code..."
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                className="pl-9"
              />
            </div>
            <SearchableSelect
              options={STATUS_OPTIONS}
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              placeholder="All statuses"
            />
            <Button type="submit">Search</Button>
          </form>
        </CardBody>
      </Card>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error instanceof ApiError ? error.message : 'Failed to load units.'}
        </div>
      ) : null}

      {isLoading ? (
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Loading units…</p>
          </CardBody>
        </Card>
      ) : data && (data.data.length > 0 || hasFilters) ? (
        <Card>
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Unit</Th>
                <Th>Building</Th>
                <Th>Property</Th>
                <Th>Rent</Th>
                <Th>Status</Th>
                <Th>Tenant</Th>
                <Th className="w-20">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {data.data.length === 0 ? (
                <EmptyRow colSpan={8} message="No units match your search." />
              ) : (
                data.data.map((unit, index) => (
                  <tr
                    key={unit.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <SerialTd page={page} pageSize={limit} index={index} />
                    <Td className="font-medium">
                      <Link
                        href={propertyUnitHref(
                          { id: unit.propertyId, slug: unit.propertySlug },
                          unit.id,
                        )}
                        className={ENTITY_NAME_LINK_CLASS}
                      >
                        {unit.unitNumber}
                      </Link>
                    </Td>
                    <Td>
                      <Link
                        href={buildingHref(unit.buildingId)}
                        className={ENTITY_NAME_LINK_CLASS}
                      >
                        {unit.buildingName}
                      </Link>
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
                          href={tenantProfileHref(unit.currentLease.residentId)}
                          className={ENTITY_NAME_LINK_CLASS}
                        >
                          {unit.currentLease.residentName}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td>
                      <Link
                        href={propertyUnitHref(
                          { id: unit.propertyId, slug: unit.propertySlug },
                          unit.id,
                        )}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="px-2"
                          aria-label={`View ${unit.unitNumber}`}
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
              <KeyRound className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              No units yet
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Add a building first, then create units you can lease to tenants.
            </p>
            <Link href="/dashboard/properties/buildings" className="mt-4">
              <Button>
                <Plus className="h-4 w-4" />
                Manage buildings
              </Button>
            </Link>
          </CardBody>
        </Card>
      )}
    </PropertiesAddonGate>
  );
}
