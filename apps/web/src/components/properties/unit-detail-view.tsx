'use client';

import {
  RESIDENT_GENDERS,
  RESIDENT_ID_TYPES,
  RESIDENT_MARITAL_STATUSES,
  formatNigeriaFriendlyDate,
} from '@saas/constants';
import {
  useLeaseRenewalRequests,
  useLeases,
  useResident,
  useUpdateUnit,
} from '@saas/hooks';
import {
  LeaseDto,
  LeaseRenewalRequestDto,
  ResidentDto,
  UnitDetailDto,
} from '@saas/types';
import { UpdateUnitInput } from '@saas/validation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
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
  formatDisplayDate,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import {
  ChevronDown,
  ExternalLink,
  FileText,
  Mail,
  MessageSquare,
  Phone,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, Fragment, useEffect, useMemo, useState } from 'react';
import {
  buildingHref,
  ENTITY_NAME_LINK_CLASS,
  propertyHref,
  resolveTenantPhotoUrl,
  tenantProfileHref,
} from '../../lib/property-utils';
import { LeaseInvoicePanel } from './tenancy/lease-payment-history';
import { RecordLeasePaymentDialog } from './tenancy/record-lease-payment-dialog';
import { SendTenantReminderDialog } from './tenancy/send-tenant-reminder-dialog';
import { TenantPortalAccessCard } from './tenancy/tenant-portal-access-card';
import {
  LeaseStatusBadge,
  formatLeaseAmount,
  formatLeaseDate,
  residentDisplayName,
} from './tenancy/tenancy-shared';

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
  { value: 'vacant', label: 'Vacant' },
  { value: 'occupied', label: 'Occupied' },
  { value: 'maintenance', label: 'Maintenance' },
];

function displayValue(value?: string | number | null) {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  return String(value);
}

function genderLabel(value?: string | null) {
  return (
    RESIDENT_GENDERS.find((item) => item.value === value)?.label ?? value ?? '—'
  );
}

function maritalStatusLabel(value?: string | null) {
  return (
    RESIDENT_MARITAL_STATUSES.find((item) => item.value === value)?.label ??
    value ??
    '—'
  );
}

function idTypeLabel(value?: string | null) {
  return (
    RESIDENT_ID_TYPES.find((item) => item.value === value)?.label ??
    value ??
    '—'
  );
}

function ProfileField({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-slate-900 dark:text-slate-100">
        {value}
      </dd>
    </div>
  );
}

function renewalTone(
  status: LeaseRenewalRequestDto['status'],
): 'gray' | 'green' | 'amber' | 'red' {
  switch (status) {
    case 'approved':
      return 'green';
    case 'pending':
      return 'amber';
    case 'declined':
    case 'cancelled':
      return 'red';
    default:
      return 'gray';
  }
}

function occupancyRank(status: LeaseDto['status']) {
  switch (status) {
    case 'active':
      return 0;
    case 'draft':
      return 1;
    case 'expired':
      return 2;
    case 'terminated':
      return 3;
    case 'cancelled':
      return 4;
    default:
      return 5;
  }
}

function OccupyingTenantCard({
  residentId,
  tenant,
  loading,
  onEmail,
  onSms,
  canNotify,
}: {
  residentId?: string;
  tenant: ResidentDto | undefined;
  loading: boolean;
  onEmail: () => void;
  onSms: () => void;
  canNotify: boolean;
}) {
  if (loading) {
    return (
      <Card>
        <CardHeader title="Current tenant" />
        <CardBody>
          <div className="animate-pulse space-y-3">
            <div className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-24 rounded-lg bg-slate-100 dark:bg-slate-800" />
          </div>
        </CardBody>
      </Card>
    );
  }

  if (!residentId) {
    return (
      <Card>
        <CardHeader
          title="Current tenant"
          description="No occupant is assigned to this unit."
        />
        <CardBody>
          <p className="text-sm text-slate-500">
            Create a lease from Tenancy to place a tenant in this unit.
          </p>
          <Link
            href="/dashboard/properties/tenancy/leases"
            className="mt-4 inline-block"
          >
            <Button size="sm">Create lease</Button>
          </Link>
        </CardBody>
      </Card>
    );
  }

  if (!tenant) {
    return (
      <Card>
        <CardHeader title="Current tenant" />
        <CardBody>
          <p className="text-sm text-slate-500">
            Occupant details could not be loaded.
          </p>
        </CardBody>
      </Card>
    );
  }

  const name = residentDisplayName(tenant);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const profile = tenant.profile;

  return (
    <Card>
      <CardHeader
        title="Current tenant"
        description="Occupying tenant profile and contact."
      />
      <CardBody className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {resolveTenantPhotoUrl(profile.photoUrl) ? (
            <img
              src={resolveTenantPhotoUrl(profile.photoUrl) ?? ''}
              alt={name}
              className="h-14 w-14 shrink-0 rounded-xl object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-base font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {initials || '?'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <Link
                  href={tenantProfileHref(tenant.id)}
                  className="text-lg font-semibold text-slate-900 hover:text-brand-700 dark:text-slate-100 dark:hover:text-brand-400"
                >
                  {name}
                </Link>
                <p className="mt-1 text-sm text-slate-500">
                  {profile.occupation || 'Occupation not recorded'}
                  {profile.numberOfOccupants
                    ? ` · ${profile.numberOfOccupants} occupant${
                        profile.numberOfOccupants === 1 ? '' : 's'
                      }`
                    : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onEmail}
                  disabled={!canNotify || !tenant.email}
                >
                  <Mail className="h-4 w-4" />
                  Email
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onSms}
                  disabled={
                    !canNotify || (!tenant.phone && !tenant.alternatePhone)
                  }
                >
                  <MessageSquare className="h-4 w-4" />
                  SMS
                </Button>
                <Link href={tenantProfileHref(tenant.id)}>
                  <Button size="sm">
                    <UserRound className="h-4 w-4" />
                    Full profile
                  </Button>
                </Link>
              </div>
            </div>
            <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {tenant.phone ? (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span>{tenant.phone}</span>
                </div>
              ) : null}
              {tenant.email ? (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span>{tenant.email}</span>
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ProfileField
            label="Date of birth"
            value={
              profile.dateOfBirth
                ? formatNigeriaFriendlyDate(profile.dateOfBirth)
                : '—'
            }
          />
          <ProfileField label="Gender" value={genderLabel(profile.gender)} />
          <ProfileField
            label="Marital status"
            value={maritalStatusLabel(profile.maritalStatus)}
          />
          <ProfileField
            label="Nationality"
            value={displayValue(profile.nationality)}
          />
          <ProfileField label="ID type" value={idTypeLabel(profile.idType)} />
          <ProfileField
            label="ID number"
            value={displayValue(profile.idNumber)}
          />
          <ProfileField
            label="Address"
            value={displayValue(profile.currentAddress)}
          />
          <ProfileField
            label="Next of kin"
            value={
              profile.nextOfKin?.fullName
                ? `${profile.nextOfKin.fullName}${
                    profile.nextOfKin.phone
                      ? ` · ${profile.nextOfKin.phone}`
                      : ''
                  }`
                : '—'
            }
          />
          <ProfileField
            label="Emergency contact"
            value={
              profile.emergencyContact?.fullName
                ? `${profile.emergencyContact.fullName}${
                    profile.emergencyContact.phone
                      ? ` · ${profile.emergencyContact.phone}`
                      : ''
                  }`
                : '—'
            }
          />
        </dl>
      </CardBody>
    </Card>
  );
}

export function UnitDetailView({ unit }: { unit: UnitDetailDto }) {
  const updateUnit = useUpdateUnit();
  const [occupancyPage, setOccupancyPage] = useState(1);
  const occupancyLimit = 20;
  const occupyingResidentId = unit.currentLease?.residentId;
  const { data: occupancyData, isLoading: occupancyLoading } = useLeases({
    unitId: unit.id,
    page: occupancyPage,
    limit: occupancyLimit,
  });
  const { data: occupyingLeaseData } = useLeases({
    unitId: unit.id,
    status: 'active',
    limit: 20,
  });
  const { data: renewalRows } = useLeaseRenewalRequests();
  const { data: occupyingTenant, isLoading: tenantLoading } = useResident(
    occupyingResidentId ?? '',
  );

  const [unitNumber, setUnitNumber] = useState(unit.unitNumber);
  const [floor, setFloor] = useState(
    unit.floor != null ? String(unit.floor) : '',
  );
  const [bedrooms, setBedrooms] = useState(
    unit.bedrooms != null ? String(unit.bedrooms) : '',
  );
  const [bathrooms, setBathrooms] = useState(unit.bathrooms ?? '');
  const [sqft, setSqft] = useState(unit.sqft != null ? String(unit.sqft) : '');
  const [rentAmount, setRentAmount] = useState(unit.rentAmount ?? '');
  const [status, setStatus] = useState(unit.status);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [reminderChannel, setReminderChannel] = useState<'email' | 'sms'>(
    'email',
  );
  const [paymentLease, setPaymentLease] = useState<LeaseDto | null>(null);
  const [selectedLeaseId, setSelectedLeaseId] = useState<string | null>(
    unit.currentLease?.id ?? null,
  );
  const [expandedOccupancyId, setExpandedOccupancyId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    setUnitNumber(unit.unitNumber);
    setFloor(unit.floor != null ? String(unit.floor) : '');
    setBedrooms(unit.bedrooms != null ? String(unit.bedrooms) : '');
    setBathrooms(unit.bathrooms ?? '');
    setSqft(unit.sqft != null ? String(unit.sqft) : '');
    setRentAmount(unit.rentAmount ?? '');
    setStatus(unit.status);
    setSelectedLeaseId((current) => current ?? unit.currentLease?.id ?? null);
  }, [unit]);

  useEffect(() => {
    setOccupancyPage(1);
  }, [unit.id]);

  const occupancy = useMemo(() => {
    const rows = occupancyData?.data ?? [];
    return [...rows].sort((a, b) => {
      const byStatus = occupancyRank(a.status) - occupancyRank(b.status);
      if (byStatus !== 0) return byStatus;
      return b.startDate.localeCompare(a.startDate);
    });
  }, [occupancyData?.data]);

  const occupyingLeases = useMemo(
    () =>
      (occupyingLeaseData?.data ?? []).filter(
        (lease) =>
          !occupyingResidentId || lease.residentId === occupyingResidentId,
      ),
    [occupyingLeaseData?.data, occupyingResidentId],
  );

  const selectedLease =
    occupancy.find((lease) => lease.id === selectedLeaseId) ??
    occupyingLeases.find((lease) => lease.id === selectedLeaseId) ??
    occupyingLeases.find((lease) => lease.status === 'active') ??
    occupancy.find((lease) => lease.status === 'active') ??
    null;

  const unitRenewals = useMemo(() => {
    const leaseIds = new Set(occupancy.map((lease) => lease.id));
    return (renewalRows ?? []).filter(
      (row) => leaseIds.has(row.leaseId) || row.unitNumber === unit.unitNumber,
    );
  }, [renewalRows, occupancy, unit.unitNumber]);

  async function handleSave(event: FormEvent) {
    event.preventDefault();

    const input: UpdateUnitInput = {
      unitNumber: unitNumber.trim(),
      status: status as UpdateUnitInput['status'],
      floor: floor ? Number(floor) : undefined,
      bedrooms: bedrooms ? Number(bedrooms) : undefined,
      bathrooms: bathrooms ? Number(bathrooms) : undefined,
      sqft: sqft ? Number(sqft) : undefined,
      rentAmount: rentAmount ? Number(rentAmount) : undefined,
    };

    try {
      await updateUnit.mutateAsync({ unitId: unit.id, input });
      notifyTransactionSuccess('Unit updated');
    } catch (submitError) {
      notifyTransactionError(
        'Could not update unit',
        submitError instanceof Error ? submitError.message : undefined,
      );
    }
  }

  function openReminder(channel: 'email' | 'sms') {
    setReminderChannel(channel);
    setReminderOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.85fr)]">
        <div className="space-y-6">
          <OccupyingTenantCard
            residentId={occupyingResidentId}
            tenant={occupyingTenant}
            loading={Boolean(occupyingResidentId) && tenantLoading}
            onEmail={() => openReminder('email')}
            onSms={() => openReminder('sms')}
            canNotify={occupyingLeases.length > 0}
          />
          {occupyingResidentId ? (
            <TenantPortalAccessCard
              residentId={occupyingResidentId}
              email={occupyingTenant?.email ?? null}
            />
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Location" />
            <CardBody className="space-y-3 text-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Property
                </p>
                <Link
                  href={propertyHref({
                    id: unit.propertyId,
                    slug: unit.propertySlug,
                  })}
                  className={`mt-1 block ${ENTITY_NAME_LINK_CLASS}`}
                >
                  {unit.propertyName}
                  {unit.propertyCode ? (
                    <span className="ml-2 text-xs font-normal text-slate-500 no-underline">
                      {unit.propertyCode}
                    </span>
                  ) : null}
                </Link>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Building
                </p>
                <Link
                  href={buildingHref(unit.buildingId)}
                  className={`mt-1 block ${ENTITY_NAME_LINK_CLASS}`}
                >
                  {unit.buildingName}
                </Link>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Status
                </p>
                <Badge
                  tone={unitStatusTone(unit.status)}
                  className="mt-1 capitalize"
                >
                  {unit.status}
                </Badge>
              </div>
              {unit.currentLease ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Current term
                  </p>
                  <p className="mt-1">
                    {formatDisplayDate(unit.currentLease.startDate)}
                    {' — '}
                    {unit.currentLease.endDate
                      ? formatDisplayDate(unit.currentLease.endDate)
                      : 'Open'}
                  </p>
                  <p className="mt-1 font-medium">
                    {formatCurrency(Number(unit.currentLease.rentAmount))}
                  </p>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Unit settings"
              description="Update the rentable unit record."
            />
            <CardBody>
              <form onSubmit={handleSave} className="space-y-4">
                <Input
                  label="Unit number / name"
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
                  <SearchableSelect
                    label="Status"
                    options={STATUS_OPTIONS}
                    value={status}
                    onChange={setStatus}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Bedrooms"
                    type="number"
                    min={0}
                    value={bedrooms}
                    onChange={(event) => setBedrooms(event.target.value)}
                  />
                  <Input
                    label="Bathrooms"
                    type="number"
                    min={0}
                    step="0.5"
                    value={bathrooms}
                    onChange={(event) => setBathrooms(event.target.value)}
                  />
                  <Input
                    label="Size (sqft)"
                    type="number"
                    min={1}
                    value={sqft}
                    onChange={(event) => setSqft(event.target.value)}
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
                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={updateUnit.isPending || !unitNumber.trim()}
                  >
                    {updateUnit.isPending ? 'Saving…' : 'Save changes'}
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>

      <div id="unit-documentation">
        <Card>
          <CardHeader
            title="Documentation"
            description="Lease agreement, identification, and payment records for this unit."
          />
          <CardBody className="space-y-6">
            {selectedLease ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ProfileField
                  label="Agreement"
                  value={
                    <span className="inline-flex items-center gap-2">
                      <FileText className="h-4 w-4 text-slate-400" />
                      <LeaseStatusBadge status={selectedLease.status} />
                    </span>
                  }
                />
                <ProfileField
                  label="Signed"
                  value={
                    selectedLease.signedAt
                      ? formatDisplayDate(selectedLease.signedAt)
                      : 'Not signed'
                  }
                />
                <ProfileField
                  label="Term"
                  value={`${formatLeaseDate(selectedLease.startDate)} — ${formatLeaseDate(selectedLease.endDate)}`}
                />
                <ProfileField
                  label="Deposit"
                  value={formatLeaseAmount(selectedLease.depositAmount)}
                />
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No lease documentation on this unit yet.
              </p>
            )}

            {occupyingTenant ? (
              <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-700/80">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Tenant identification
                </p>
                <dl className="mt-3 grid gap-4 sm:grid-cols-3">
                  <ProfileField
                    label="ID type"
                    value={idTypeLabel(occupyingTenant.profile.idType)}
                  />
                  <ProfileField
                    label="ID number"
                    value={displayValue(occupyingTenant.profile.idNumber)}
                  />
                  <ProfileField
                    label="Guarantor"
                    value={displayValue(
                      occupyingTenant.profile.guarantor?.fullName,
                    )}
                  />
                </dl>
              </div>
            ) : null}

            {selectedLease ? (
              <div className="overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                <LeaseInvoicePanel
                  lease={selectedLease}
                  onRecordPayment={setPaymentLease}
                />
              </div>
            ) : null}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Renewal history"
          description="Renewal requests submitted for leases on this unit."
        />
        <Table>
          <thead>
            <tr>
              <SerialTh />
              <Th>Tenant</Th>
              <Th>Requested</Th>
              <Th>Term</Th>
              <Th>Current end</Th>
              <Th>Status</Th>
              <Th>Reviewed</Th>
            </tr>
          </thead>
          <tbody>
            {!unitRenewals.length ? (
              <EmptyRow
                colSpan={7}
                message="No renewal requests have been recorded for this unit."
              />
            ) : (
              unitRenewals.map((row, index) => (
                <tr key={row.id}>
                  <SerialTd
                    index={index}
                    page={1}
                    pageSize={unitRenewals.length}
                  />
                  <Td>
                    <Link
                      href={tenantProfileHref(row.residentId)}
                      className={ENTITY_NAME_LINK_CLASS}
                    >
                      {row.residentName}
                    </Link>
                  </Td>
                  <Td>{formatDisplayDate(row.createdAt)}</Td>
                  <Td>{row.requestedTermMonths} months</Td>
                  <Td>
                    {row.currentEndDate
                      ? formatDisplayDate(row.currentEndDate)
                      : '—'}
                  </Td>
                  <Td>
                    <Badge
                      tone={renewalTone(row.status)}
                      className="capitalize"
                    >
                      {row.status}
                    </Badge>
                  </Td>
                  <Td>
                    {row.reviewedAt ? formatDisplayDate(row.reviewedAt) : '—'}
                    {row.reviewNote ? (
                      <p className="mt-1 text-xs text-slate-500">
                        {row.reviewNote}
                      </p>
                    ) : null}
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </Card>

      <Card>
        <CardHeader
          title="Occupancy history"
          description="Current and past tenants who have occupied this unit."
        />
        <Table>
          <thead>
            <tr>
              <SerialTh />
              <Th>Tenant</Th>
              <Th>Term</Th>
              <Th>Rent</Th>
              <Th>Paid</Th>
              <Th>Status</Th>
              <Th>Occupancy</Th>
              <Th className="w-28">Records</Th>
            </tr>
          </thead>
          <tbody>
            {occupancyLoading ? (
              <EmptyRow colSpan={8} message="Loading occupancy history…" />
            ) : !occupancy.length ? (
              <EmptyRow
                colSpan={8}
                message="No occupancy records yet. Leases created for this unit will appear here."
              />
            ) : (
              occupancy.map((lease, index) => {
                const expanded = expandedOccupancyId === lease.id;
                const isCurrent = lease.status === 'active';
                return (
                  <Fragment key={lease.id}>
                    <tr
                      className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      onClick={() => {
                        setSelectedLeaseId(lease.id);
                        setExpandedOccupancyId(expanded ? null : lease.id);
                      }}
                    >
                      <SerialTd
                        index={index}
                        page={occupancyPage}
                        pageSize={occupancyLimit}
                      />
                      <Td className="font-medium">
                        <Link
                          href={tenantProfileHref(lease.residentId)}
                          className={ENTITY_NAME_LINK_CLASS}
                          onClick={(event) => event.stopPropagation()}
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
                      <Td>{formatLeaseAmount(lease.rentAmount)}</Td>
                      <Td>{formatLeaseAmount(lease.amountPaid)}</Td>
                      <Td>
                        <LeaseStatusBadge status={lease.status} />
                      </Td>
                      <Td>
                        <Badge tone={isCurrent ? 'green' : 'gray'}>
                          {isCurrent ? 'Current' : 'Past'}
                        </Badge>
                      </Td>
                      <Td>
                        <span className="inline-flex items-center gap-1 text-sm text-slate-500">
                          Details
                          <ChevronDown
                            className={`h-4 w-4 transition-transform ${
                              expanded ? 'rotate-180' : ''
                            }`}
                          />
                        </span>
                      </Td>
                    </tr>
                    {expanded ? (
                      <tr className="bg-slate-50/70 dark:bg-slate-900/40">
                        <Td colSpan={8}>
                          <div className="flex flex-wrap items-center justify-between gap-3 py-2">
                            <p className="text-sm text-slate-600 dark:text-slate-300">
                              Balance {formatLeaseAmount(lease.balanceDue)}
                              {lease.signedAt
                                ? ` · Signed ${formatDisplayDate(lease.signedAt)}`
                                : ' · Agreement not signed'}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <Link
                                href={tenantProfileHref(lease.residentId)}
                                className="inline-flex"
                              >
                                <Button size="sm" variant="outline">
                                  <ExternalLink className="h-4 w-4" />
                                  View tenant profile
                                </Button>
                              </Link>
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedLeaseId(lease.id);
                                  document
                                    .getElementById('unit-documentation')
                                    ?.scrollIntoView({ behavior: 'smooth' });
                                }}
                              >
                                Show invoice
                              </Button>
                            </div>
                          </div>
                        </Td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </Table>
        {occupancyData?.meta ? (
          <Pagination
            page={occupancyData.meta.page}
            totalPages={occupancyData.meta.totalPages}
            total={occupancyData.meta.total}
            pageSize={occupancyLimit}
            onPageChange={setOccupancyPage}
          />
        ) : null}
      </Card>

      <RecordLeasePaymentDialog
        lease={paymentLease}
        open={Boolean(paymentLease)}
        onOpenChange={(open) => {
          if (!open) setPaymentLease(null);
        }}
      />
      {occupyingResidentId ? (
        <SendTenantReminderDialog
          residentId={occupyingResidentId}
          tenantName={
            occupyingTenant
              ? residentDisplayName(occupyingTenant)
              : (unit.currentLease?.residentName ?? 'Tenant')
          }
          leases={occupyingLeases}
          open={reminderOpen}
          onOpenChange={setReminderOpen}
          initialChannel={reminderChannel}
        />
      ) : null}
    </div>
  );
}
