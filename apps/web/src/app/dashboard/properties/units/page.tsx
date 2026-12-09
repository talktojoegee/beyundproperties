'use client';

import { useUnitStatusCounts, useUnitsInventory } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyRow,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatCurrency,
} from '@saas/ui';
import { Building2, Eye, KeyRound, MapPin, Plus } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { PropertiesAddonGate } from '../../../../components/properties/properties-addon-gate';
import {
  ManageUnitCard,
  ManageUnitCardSkeleton,
} from '../../../../components/properties/manage-unit-card';
import {
  ManageUnitsToolbar,
  type ManageUnitsView,
} from '../../../../components/properties/manage-units-toolbar';
import { UnitStatusFilterStrip } from '../../../../components/properties/unit-status-filter-strip';
import {
  buildingHref,
  propertyHref,
  propertyUnitHref,
  tenantProfileHref,
} from '../../../../lib/property-utils';
import type { UnitStatusDto } from '@saas/types';

function unitStatusTone(status: UnitStatusDto): 'gray' | 'green' | 'amber' {
  switch (status) {
    case 'vacant':
      return 'green';
    case 'maintenance':
      return 'amber';
    default:
      return 'gray';
  }
}

const VIEW_STORAGE_KEY = 'saas-units-manage-view';

export default function ManageUnitsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [view, setView] = useState<ManageUnitsView>('grid');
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

  function changeView(next: ManageUnitsView) {
    setView(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  const { counts, isLoading: countsLoading } = useUnitStatusCounts();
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
      description="Every leasable space across buildings — filter, preview, and open details."
      action={
        <Link href="/dashboard/properties/buildings">
          <Button variant="outline" size="sm" className="rounded-xl">
            <Plus className="h-4 w-4" />
            Add from a building
          </Button>
        </Link>
      }
    >
      <div className="space-y-5">
        <UnitStatusFilterStrip
          activeStatus={status}
          counts={counts}
          isLoading={countsLoading}
          onStatusChange={(nextStatus) => {
            setStatus(nextStatus);
            setPage(1);
          }}
        />

        <ManageUnitsToolbar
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
              : 'Failed to load units.'}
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
                <ManageUnitCardSkeleton key={index} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
                <p className="mt-3 text-sm text-slate-500">Loading units…</p>
              </div>
            )}
          </div>
        )}

        {!isLoading &&
          !error &&
          data &&
          (data.data.length > 0 || hasFilters) &&
          (view === 'grid' ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.data.length === 0 ? (
                  <p className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white/60 py-12 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-slate-900/40">
                    No units match your search.
                  </p>
                ) : (
                  data.data.map((unit) => (
                    <ManageUnitCard key={unit.id} unit={unit} />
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
                    <Th>Unit</Th>
                    <Th>Rent</Th>
                    <Th>Status</Th>
                    <Th className="w-20">Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.length === 0 ? (
                    <EmptyRow
                      colSpan={5}
                      message="No units match your search."
                    />
                  ) : (
                    data.data.map((unit, index) => {
                      const property = {
                        id: unit.propertyId,
                        slug: unit.propertySlug,
                      };

                      return (
                        <tr
                          key={unit.id}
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
                                href={propertyUnitHref(property, unit.id)}
                                className="text-base font-semibold text-slate-900 hover:text-brand-600 dark:text-slate-100"
                              >
                                Unit {unit.unitNumber}
                              </Link>
                              <Link
                                href={buildingHref(unit.buildingId)}
                                className="flex items-center gap-1 text-sm text-slate-600 hover:text-brand-600 dark:text-slate-300"
                              >
                                <Building2 className="h-3.5 w-3.5 shrink-0" />
                                {unit.buildingName}
                              </Link>
                              <Link
                                href={propertyHref(property)}
                                className="flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"
                              >
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                {unit.propertyName}
                              </Link>
                              {unit.currentLease ? (
                                <Link
                                  href={tenantProfileHref(
                                    unit.currentLease.residentId,
                                  )}
                                  className="text-xs text-slate-400 hover:text-brand-600"
                                >
                                  Tenant: {unit.currentLease.residentName}
                                </Link>
                              ) : null}
                            </div>
                          </Td>
                          <Td>
                            {unit.rentAmount ? (
                              <span className="font-medium text-slate-900 dark:text-slate-100">
                                {formatCurrency(Number(unit.rentAmount))}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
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
                            <Link href={propertyUnitHref(property, unit.id)}>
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

        {!isLoading && !error && data?.data.length === 0 && !hasFilters && (
          <Card className="rounded-2xl border-slate-200/80 dark:border-white/10">
            <CardBody className="flex flex-col items-center py-14 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/40">
                <KeyRound className="h-7 w-7" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                No units yet
              </h3>
              <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                Add a building first, then create units you can lease to
                tenants.
              </p>
              <Link href="/dashboard/properties/buildings" className="mt-6">
                <Button className="rounded-xl">
                  <Plus className="h-4 w-4" />
                  Manage buildings
                </Button>
              </Link>
            </CardBody>
          </Card>
        )}
      </div>
    </PropertiesAddonGate>
  );
}
