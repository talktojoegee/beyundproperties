'use client';

import {
  useActivateLease,
  useBuildingUnits,
  useCancelLease,
  useCreateLease,
  useLeases,
  useProperties,
  useProperty,
  useResidents,
  useTenancyFeeTypes,
  useTerminateLease,
} from '@saas/hooks';
import { LeaseDto, LeaseStatusDto, TenancyFeeTypeOptionDto } from '@saas/types';
import {
  Button,
  Card,
  CardBody,
  DatePicker,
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
import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ENTITY_NAME_LINK_CLASS,
  leaseUnitHref,
  propertyHref,
  tenantProfileHref,
} from '../../../lib/property-utils';
import { LeaseInvoicePanel } from './lease-payment-history';
import { RecordLeasePaymentDialog } from './record-lease-payment-dialog';
import {
  LEASE_STATUS_OPTIONS,
  LeaseStatusBadge,
  daysUntilDate,
  formatLeaseAmount,
  formatLeaseDate,
  needsLeasePayment,
} from './tenancy-shared';

type TenancyLeasesView = 'leases' | 'move' | 'renewals' | 'evictions';

export function TenancyLeasesPanel({
  view = 'leases',
}: {
  view?: TenancyLeasesView;
}) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<LeaseStatusDto | ''>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [paymentLease, setPaymentLease] = useState<LeaseDto | null>(null);
  const [selectedLease, setSelectedLease] = useState<LeaseDto | null>(null);
  const limit = 20;

  useEffect(() => {
    setPage(1);
    setSelectedLease(null);
  }, [view]);

  const leaseQuery = useMemo(() => {
    if (view === 'move') {
      return { page, limit, statuses: 'draft,terminated' as const };
    }
    if (view === 'renewals') {
      return {
        page,
        limit,
        status: 'active' as const,
        renewalWithinDays: 90,
      };
    }
    if (view === 'evictions') {
      return { page, limit, status: 'terminated' as const };
    }
    return {
      page,
      limit,
      status: status || undefined,
    };
  }, [view, page, limit, status]);

  const { data, isLoading } = useLeases(leaseQuery);

  const activateLease = useActivateLease();
  const cancelLease = useCancelLease();
  const terminateLease = useTerminateLease();

  const rows = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;
  const total = data?.meta.total ?? 0;
  const showActionsColumn = view !== 'renewals';
  const colSpan =
    9 + (view === 'renewals' ? 1 : 0) + (showActionsColumn ? 1 : 0);

  useEffect(() => {
    if (!selectedLease) {
      return;
    }
    const refreshed = rows.find((lease) => lease.id === selectedLease.id);
    if (refreshed) {
      setSelectedLease(refreshed);
    }
  }, [rows, selectedLease?.id]);

  async function handleActivate(lease: LeaseDto) {
    try {
      const updated = await activateLease.mutateAsync(lease.id);
      notifyTransactionSuccess('Lease activated');
      setSelectedLease(updated);
    } catch (error) {
      notifyTransactionError(
        'Could not activate lease',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  async function handleCancelDraft(lease: LeaseDto) {
    try {
      const updated = await cancelLease.mutateAsync(lease.id);
      notifyTransactionSuccess('Draft lease cancelled');
      setSelectedLease(updated);
    } catch (error) {
      notifyTransactionError(
        'Could not cancel draft',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  async function handleTerminate(lease: LeaseDto) {
    try {
      const updated = await terminateLease.mutateAsync(lease.id);
      notifyTransactionSuccess('Lease terminated');
      setSelectedLease(updated);
    } catch (error) {
      notifyTransactionError(
        'Could not terminate lease',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  const emptyMessage =
    view === 'move'
      ? 'No pending move-ins or recent move-outs.'
      : view === 'renewals'
        ? 'No leases expiring within the next 90 days.'
        : view === 'evictions'
          ? 'No terminated leases or notices on record.'
          : 'No lease agreements yet. Create a lease to assign a tenant to a unit.';

  const listHint =
    view === 'move'
      ? 'Draft leases (move-in) and terminated leases (move-out). Click a row for full details.'
      : view === 'renewals'
        ? 'Active leases expiring within 90 days. Click a row for full details.'
        : view === 'evictions'
          ? 'Terminated leases and notice records. Click a row for full details.'
          : 'Click a lease to open its invoice, payments, and receipt.';

  if (selectedLease) {
    return (
      <>
        <Card>
          <CardBody className="border-b border-slate-200/80 dark:border-slate-700/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Lease details for unit {selectedLease.unitNumber} ·{' '}
                {selectedLease.residentName}
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedLease.status === 'draft' ? (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={activateLease.isPending}
                      onClick={() => handleActivate(selectedLease)}
                    >
                      Activate
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={cancelLease.isPending}
                      onClick={() => handleCancelDraft(selectedLease)}
                    >
                      Cancel draft
                    </Button>
                  </>
                ) : null}
                {selectedLease.status === 'active' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={terminateLease.isPending}
                    onClick={() => handleTerminate(selectedLease)}
                  >
                    Terminate
                  </Button>
                ) : null}
              </div>
            </div>
          </CardBody>
          <CardBody className="p-0">
            <LeaseInvoicePanel
              lease={selectedLease}
              onBack={() => setSelectedLease(null)}
              onRecordPayment={setPaymentLease}
            />
          </CardBody>
        </Card>

        <RecordLeasePaymentDialog
          lease={paymentLease}
          open={Boolean(paymentLease)}
          onOpenChange={(open) => {
            if (!open) setPaymentLease(null);
          }}
        />
      </>
    );
  }

  return (
    <>
      <Card>
        <CardBody className="border-b border-slate-200/80 dark:border-slate-700/80">
          <div className="flex flex-wrap items-end justify-between gap-3">
            {view === 'leases' ? (
              <div className="w-44">
                <SearchableSelect
                  label="Status"
                  value={status}
                  onChange={(value) => {
                    setStatus(value as LeaseStatusDto | '');
                    setPage(1);
                  }}
                  options={LEASE_STATUS_OPTIONS.map((option) => ({
                    value: option.value,
                    label: option.label,
                  }))}
                />
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {listHint}
              </p>
            )}
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New lease
            </Button>
          </div>
          {view === 'leases' ? (
            <p className="mt-2 text-xs text-slate-500">{listHint}</p>
          ) : null}
        </CardBody>

        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Unit</Th>
                <Th>Tenant</Th>
                <Th>Term</Th>
                {view === 'renewals' ? <Th>Days left</Th> : null}
                <Th>Annual rent</Th>
                <Th>Paid</Th>
                <Th>Balance</Th>
                <Th>Status</Th>
                {showActionsColumn ? (
                  <Th className="text-right">Actions</Th>
                ) : null}
                <Th className="text-right">Open</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={colSpan} message="Loading leases…" />
              ) : !rows.length ? (
                <EmptyRow colSpan={colSpan} message={emptyMessage} />
              ) : (
                rows.map((lease, index) => {
                  const daysLeft = daysUntilDate(lease.endDate);
                  const unitHref = leaseUnitHref(lease);

                  return (
                    <tr
                      key={lease.id}
                      className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      onClick={() => setSelectedLease(lease)}
                    >
                      <SerialTd index={index} page={page} pageSize={limit} />
                      <Td
                        className="font-medium"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {unitHref ? (
                          <Link
                            href={unitHref}
                            className={ENTITY_NAME_LINK_CLASS}
                          >
                            {lease.unitNumber}
                          </Link>
                        ) : (
                          lease.unitNumber
                        )}
                      </Td>
                      <Td onClick={(event) => event.stopPropagation()}>
                        <Link
                          href={tenantProfileHref(lease.residentId)}
                          className={ENTITY_NAME_LINK_CLASS}
                        >
                          {lease.residentName}
                        </Link>
                      </Td>
                      <Td>
                        <div>{formatLeaseDate(lease.startDate)}</div>
                        <div className="text-xs text-slate-500">
                          to {formatLeaseDate(lease.endDate)}
                        </div>
                      </Td>
                      {view === 'renewals' ? <Td>{daysLeft ?? '—'}</Td> : null}
                      <Td>{formatLeaseAmount(lease.rentAmount)}</Td>
                      <Td>{formatLeaseAmount(lease.amountPaid)}</Td>
                      <Td>{formatLeaseAmount(lease.balanceDue)}</Td>
                      <Td>
                        <LeaseStatusBadge status={lease.status} />
                      </Td>
                      {showActionsColumn ? (
                        <Td
                          className="text-right"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="flex flex-wrap justify-end gap-2">
                            {lease.status === 'draft' ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  disabled={activateLease.isPending}
                                  onClick={() => handleActivate(lease)}
                                >
                                  Activate
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={cancelLease.isPending}
                                  onClick={() => handleCancelDraft(lease)}
                                >
                                  Cancel draft
                                </Button>
                              </>
                            ) : null}
                            {lease.status === 'active' ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  disabled={terminateLease.isPending}
                                  onClick={() => handleTerminate(lease)}
                                >
                                  Terminate
                                </Button>
                                {needsLeasePayment(lease) ? (
                                  <Button
                                    size="sm"
                                    onClick={() => setPaymentLease(lease)}
                                  >
                                    Record payment
                                  </Button>
                                ) : null}
                              </>
                            ) : null}
                          </div>
                        </Td>
                      ) : null}
                      <Td className="text-right">
                        <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-600">
                          Details
                          <ChevronRight className="h-4 w-4" />
                        </span>
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
        </CardBody>

        {data?.meta ? (
          <CardBody className="border-t border-slate-200/80 py-3 dark:border-slate-700/80">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              pageSize={limit}
              onPageChange={setPage}
            />
          </CardBody>
        ) : null}
      </Card>

      <CreateLeaseDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <RecordLeasePaymentDialog
        lease={paymentLease}
        open={Boolean(paymentLease)}
        onOpenChange={(open) => {
          if (!open) setPaymentLease(null);
        }}
      />
    </>
  );
}

function FieldHint({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{message}</p>
  );
}

type FeeLineDraft = {
  key: string;
  feeTypeOptionId: string;
  amount: string;
};

function CreateLeaseDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [propertyId, setPropertyId] = useState('');
  const [buildingId, setBuildingId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [residentId, setResidentId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [rentAmount, setRentAmount] = useState('');
  const [amountPaidNow, setAmountPaidNow] = useState('');
  const [amountPaidError, setAmountPaidError] = useState<string | null>(null);
  const [feeLines, setFeeLines] = useState<FeeLineDraft[]>([]);

  const { data: properties } = useProperties({ page: 1, limit: 100 });
  const { data: property, isLoading: propertyLoading } =
    useProperty(propertyId);
  const { data: unitsPage, isLoading: unitsLoading } = useBuildingUnits(
    buildingId,
    Boolean(buildingId),
  );
  const units = unitsPage?.data;
  const { data: residents } = useResidents({ page: 1, limit: 100 });
  const { data: feeTypes } = useTenancyFeeTypes();
  const createLease = useCreateLease();

  const buildings = property?.buildings ?? [];
  const vacantUnits = useMemo(
    () => (units ?? []).filter((unit) => unit.status === 'vacant'),
    [units],
  );

  const feeTypeOptions = feeTypes ?? [];
  const feeTypesById = useMemo(() => {
    const map = new Map<string, TenancyFeeTypeOptionDto>();
    for (const fee of feeTypeOptions) {
      map.set(fee.id, fee);
    }
    return map;
  }, [feeTypeOptions]);

  const feesTotal = useMemo(
    () =>
      feeLines.reduce((sum, line) => {
        const amount = Number(line.amount);
        return sum + (Number.isFinite(amount) ? amount : 0);
      }, 0),
    [feeLines],
  );

  const usedFeeTypeIds = useMemo(
    () => new Set(feeLines.map((line) => line.feeTypeOptionId).filter(Boolean)),
    [feeLines],
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    const today = new Date();
    const nextYear = new Date(today);
    nextYear.setFullYear(today.getFullYear() + 1);

    setPropertyId('');
    setBuildingId('');
    setUnitId('');
    setResidentId('');
    setStartDate(today.toISOString().slice(0, 10));
    setEndDate(nextYear.toISOString().slice(0, 10));
    setRentAmount('');
    setAmountPaidNow('');
    setAmountPaidError(null);
    setFeeLines([]);
  }, [open]);

  useEffect(() => {
    if (!propertyId || buildingId || propertyLoading) {
      return;
    }

    if (buildings.length === 1) {
      setBuildingId(buildings[0].id);
    }
  }, [propertyId, buildingId, buildings, propertyLoading]);

  function validateAmountPaidNow(rent: string, paidNow: string, fees: number) {
    if (!paidNow) {
      setAmountPaidError(null);
      return true;
    }
    const rentNum = Number(rent);
    const paidNum = Number(paidNow);
    if (Number.isNaN(rentNum) || Number.isNaN(paidNum)) {
      setAmountPaidError(null);
      return true;
    }
    if (paidNum > rentNum + fees + 0.0001) {
      setAmountPaidError(
        'Amount paid now cannot exceed annual rent plus selected fees.',
      );
      return false;
    }
    setAmountPaidError(null);
    return true;
  }

  function addFeeLine(preferredFeeTypeId?: string) {
    const available = feeTypeOptions.find(
      (fee) =>
        fee.id === preferredFeeTypeId ||
        (!usedFeeTypeIds.has(fee.id) && fee.slug !== 'other'),
    );
    const fallback =
      available ??
      feeTypeOptions.find((fee) => fee.slug === 'other') ??
      feeTypeOptions[0];

    if (!fallback) {
      return;
    }

    setFeeLines((current) => [
      ...current,
      {
        key: `${fallback.id}-${Date.now()}-${current.length}`,
        feeTypeOptionId: fallback.id,
        amount: '',
      },
    ]);
  }

  function updateFeeLine(key: string, patch: Partial<FeeLineDraft>) {
    setFeeLines((current) => {
      const next = current.map((line) =>
        line.key === key ? { ...line, ...patch } : line,
      );
      validateAmountPaidNow(
        rentAmount,
        amountPaidNow,
        next.reduce((sum, line) => sum + (Number(line.amount) || 0), 0),
      );
      return next;
    });
  }

  function removeFeeLine(key: string) {
    setFeeLines((current) => {
      const next = current.filter((line) => line.key !== key);
      validateAmountPaidNow(
        rentAmount,
        amountPaidNow,
        next.reduce((sum, line) => sum + (Number(line.amount) || 0), 0),
      );
      return next;
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!validateAmountPaidNow(rentAmount, amountPaidNow, feesTotal)) {
      return;
    }

    const incompleteFee = feeLines.find(
      (line) =>
        !line.feeTypeOptionId || !line.amount || Number(line.amount) <= 0,
    );
    if (incompleteFee) {
      notifyTransactionError(
        'Could not create lease',
        'Each fee line needs a fee type and an amount greater than zero.',
      );
      return;
    }

    try {
      await createLease.mutateAsync({
        unitId,
        residentId,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : undefined,
        rentAmount: Number(rentAmount),
        amountPaidNow: amountPaidNow ? Number(amountPaidNow) : undefined,
        feeLineItems: feeLines.map((line) => ({
          feeTypeOptionId: line.feeTypeOptionId,
          amount: Number(line.amount),
          label: feeTypesById.get(line.feeTypeOptionId)?.label,
        })),
      });
      notifyTransactionSuccess('Lease created');
      onOpenChange(false);
    } catch (error) {
      notifyTransactionError(
        'Could not create lease',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  const buildingHint = !propertyId
    ? 'Select a property first.'
    : propertyLoading
      ? 'Loading buildings…'
      : buildings.length === 0
        ? 'This property has no buildings yet. Add a building and units under Properties before creating a lease.'
        : undefined;

  const unitHint = !buildingId
    ? 'Select a building first.'
    : unitsLoading
      ? 'Loading units…'
      : vacantUnits.length === 0
        ? 'No vacant units in this building. Mark a unit as vacant or add units under the property.'
        : undefined;

  return (
    <Dialog
      open={open}
      onClose={() => onOpenChange(false)}
      title="New lease agreement"
      description="Assign a tenant to a vacant unit. Leases start as draft until activated."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Property & unit
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 sm:col-span-2">
              <SearchableSelect
                label="Property"
                value={propertyId}
                onChange={(value) => {
                  setPropertyId(value);
                  setBuildingId('');
                  setUnitId('');
                  setRentAmount('');
                }}
                options={[
                  { value: '', label: 'Select property' },
                  ...(properties?.data ?? []).map((item) => ({
                    value: item.id,
                    label: item.name,
                  })),
                ]}
              />
            </div>
            <div className="min-w-0">
              <SearchableSelect
                label="Building"
                value={buildingId}
                onChange={(value) => {
                  setBuildingId(value);
                  setUnitId('');
                  setRentAmount('');
                }}
                disabled={
                  !propertyId || propertyLoading || buildings.length === 0
                }
                options={[
                  {
                    value: '',
                    label: propertyLoading
                      ? 'Loading buildings…'
                      : buildings.length === 0
                        ? 'No buildings available'
                        : 'Select building',
                  },
                  ...buildings.map((building) => ({
                    value: building.id,
                    label: building.name,
                    description:
                      building.unitCount === 1
                        ? '1 unit'
                        : `${building.unitCount} units`,
                  })),
                ]}
              />
              <FieldHint message={buildingHint} />
              {propertyId && !propertyLoading && buildings.length === 0 ? (
                <Link
                  href={propertyHref({
                    id: propertyId,
                    slug: property?.slug,
                  })}
                  className="mt-1 inline-block text-xs font-medium text-brand-600 hover:underline"
                >
                  Open property to add buildings
                </Link>
              ) : null}
            </div>
            <div className="min-w-0">
              <SearchableSelect
                label="Unit"
                value={unitId}
                onChange={(value) => {
                  setUnitId(value);
                  const unit = vacantUnits.find((item) => item.id === value);
                  if (unit?.rentAmount) {
                    setRentAmount(unit.rentAmount);
                    validateAmountPaidNow(
                      unit.rentAmount,
                      amountPaidNow,
                      feesTotal,
                    );
                  }
                }}
                disabled={
                  !buildingId || unitsLoading || vacantUnits.length === 0
                }
                options={[
                  {
                    value: '',
                    label: unitsLoading
                      ? 'Loading units…'
                      : vacantUnits.length === 0
                        ? 'No vacant units'
                        : 'Select unit',
                  },
                  ...vacantUnits.map((unit) => ({
                    value: unit.id,
                    label: unit.unitNumber,
                    description: unit.rentAmount
                      ? `Vacant · ₦${Number(unit.rentAmount).toLocaleString()}`
                      : 'Vacant',
                  })),
                ]}
              />
              <FieldHint message={unitHint} />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Tenant
          </h3>
          <SearchableSelect
            label="Tenant"
            value={residentId}
            onChange={setResidentId}
            options={[
              { value: '', label: 'Select tenant' },
              ...(residents?.data ?? []).map((resident) => ({
                value: resident.id,
                label: `${resident.firstName} ${resident.lastName}`.trim(),
                description: resident.phone ?? resident.email ?? undefined,
              })),
            ]}
          />
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Lease terms
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <DatePicker
              label="Start date"
              value={startDate}
              onChange={setStartDate}
              placeholder="dd/mm/yyyy"
            />
            <DatePicker
              label="End date"
              value={endDate}
              onChange={setEndDate}
              min={startDate || undefined}
              placeholder="dd/mm/yyyy"
            />
          </div>
          <Input
            label="Annual rent (₦)"
            type="number"
            min="0"
            step="0.01"
            value={rentAmount}
            onChange={(event) => {
              setRentAmount(event.target.value);
              validateAmountPaidNow(
                event.target.value,
                amountPaidNow,
                feesTotal,
              );
            }}
            required
          />
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Fees & charges
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Add caution, legal, agency, and other move-in charges.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => addFeeLine()}
              disabled={!feeTypeOptions.length}
            >
              <Plus className="h-3.5 w-3.5" />
              Add fee line
            </Button>
          </div>

          {feeLines.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500 dark:border-slate-700">
              No fee lines yet. Add caution fee, legal fee, agency fee, or other
              charges as needed.
            </div>
          ) : (
            <div className="space-y-3">
              {feeLines.map((line, index) => {
                const selected = feeTypesById.get(line.feeTypeOptionId);
                return (
                  <div
                    key={line.key}
                    className="grid gap-3 rounded-lg border border-slate-200/80 p-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] dark:border-slate-700/80"
                  >
                    <SearchableSelect
                      label={index === 0 ? 'Fee type' : undefined}
                      value={line.feeTypeOptionId}
                      onChange={(value) =>
                        updateFeeLine(line.key, { feeTypeOptionId: value })
                      }
                      options={feeTypeOptions
                        .filter(
                          (fee) =>
                            fee.id === line.feeTypeOptionId ||
                            !usedFeeTypeIds.has(fee.id) ||
                            fee.slug === 'other',
                        )
                        .map((fee) => ({
                          value: fee.id,
                          label: fee.label,
                          description: fee.description ?? undefined,
                        }))}
                    />
                    <Input
                      label={index === 0 ? 'Amount (₦)' : undefined}
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={line.amount}
                      onChange={(event) =>
                        updateFeeLine(line.key, { amount: event.target.value })
                      }
                      placeholder={
                        selected
                          ? `e.g. ${selected.label.toLowerCase()}`
                          : '0.00'
                      }
                      required
                    />
                    <div className={index === 0 ? 'pt-6' : 'pt-0 sm:pt-0'}>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => removeFeeLine(line.key)}
                        aria-label={`Remove ${selected?.label ?? 'fee line'}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-900/40">
            <span className="text-slate-600 dark:text-slate-300">
              Fees total
            </span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {formatLeaseAmount(feesTotal.toFixed(2))}
            </span>
          </div>

          <div>
            <Input
              label="Amount paid now (₦)"
              type="number"
              min="0"
              step="0.01"
              value={amountPaidNow}
              onChange={(event) => {
                setAmountPaidNow(event.target.value);
                validateAmountPaidNow(
                  rentAmount,
                  event.target.value,
                  feesTotal,
                );
              }}
              error={amountPaidError ?? undefined}
              placeholder="Cash collected at signing"
            />
            <FieldHint message="What the tenant is paying today. On activation this is allocated to fees first, then rent." />
          </div>
        </section>

        <div className="flex justify-end gap-2 border-t border-slate-200/80 pt-4 dark:border-slate-700/80">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={
              createLease.isPending ||
              Boolean(amountPaidError) ||
              !propertyId ||
              !buildingId ||
              !unitId ||
              !residentId ||
              !startDate ||
              !rentAmount
            }
          >
            {createLease.isPending ? 'Saving…' : 'Create lease'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
