'use client';

import {
  RESIDENT_GENDERS,
  RESIDENT_ID_TYPES,
  RESIDENT_MARITAL_STATUSES,
  RESIDENT_TITLES,
  formatNigeriaFriendlyDate,
} from '@saas/constants';
import {
  useDeleteResidentPhoto,
  useLeases,
  useResident,
  useUpdateResident,
  useUploadResidentPhoto,
} from '@saas/hooks';
import { LeaseDto, ResidentProfileDto } from '@saas/types';
import {
  CreateResidentInput,
  residentDtoToRegistrationForm,
} from '@saas/validation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  EmptyRow,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatCurrency,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Mail,
  Pencil,
  Phone,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { LeaseInvoicePanel } from './lease-payment-history';
import { RecordLeasePaymentDialog } from './record-lease-payment-dialog';
import { SendTenantReminderDialog } from './send-tenant-reminder-dialog';
import { TenantDocumentsCard } from './tenant-documents-card';
import { TenantMaintenanceCard } from './tenant-maintenance-card';
import { TenantPortalAccessCard } from './tenant-portal-access-card';
import { TenantRegistrationForm } from './tenant-registration-form';
import { resolveTenantPhotoUrl } from '../../../lib/property-utils';
import {
  LeaseStatusBadge,
  formatLeaseAmount,
  formatLeaseDate,
  residentDisplayName,
} from './tenancy-shared';

function displayValue(value?: string | number | null) {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  return String(value);
}

function titleLabel(value?: string | null) {
  return (
    RESIDENT_TITLES.find((item) => item.value === value)?.label ?? value ?? '—'
  );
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

function ProfileSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      <CardBody className="p-5">{children}</CardBody>
    </Card>
  );
}

function ProfileGrid({ children }: { children: React.ReactNode }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
  );
}

function ProfileField({
  label,
  value,
  className,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-slate-900 dark:text-slate-100">
        {value}
      </dd>
    </div>
  );
}

function ContactPersonBlock({
  person,
  emptyLabel,
}: {
  person?: ResidentProfileDto['nextOfKin'] | null;
  emptyLabel: string;
}) {
  if (!person?.fullName?.trim()) {
    return <p className="text-sm text-slate-500">{emptyLabel}</p>;
  }

  return (
    <ProfileGrid>
      <ProfileField label="Full name" value={person.fullName} />
      <ProfileField
        label="Relationship"
        value={displayValue(person.relationship)}
      />
      <ProfileField label="Phone" value={displayValue(person.phone)} />
      <ProfileField
        label="Address"
        value={displayValue(person.address)}
        className="sm:col-span-2 lg:col-span-3"
      />
    </ProfileGrid>
  );
}

export function TenantProfileView({ tenantId }: { tenantId: string }) {
  const { data: tenant, isLoading } = useResident(tenantId);
  const { data: leasesData, isLoading: leasesLoading } = useLeases({
    residentId: tenantId,
    limit: 50,
  });
  const updateResident = useUpdateResident();
  const uploadPhoto = useUploadResidentPhoto();
  const deletePhoto = useDeleteResidentPhoto();
  const [paymentLease, setPaymentLease] = useState<LeaseDto | null>(null);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selectedLeaseId, setSelectedLeaseId] = useState<string | null>(null);

  const leases = useMemo(() => {
    const rows = leasesData?.data ?? [];
    const rank = (status: LeaseDto['status']) => {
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
    };
    return [...rows].sort((a, b) => {
      const byStatus = rank(a.status) - rank(b.status);
      if (byStatus !== 0) return byStatus;
      return a.unitNumber.localeCompare(b.unitNumber);
    });
  }, [leasesData?.data]);

  const selectedLease =
    leases.find((lease) => lease.id === selectedLeaseId) ?? null;

  async function handleUpdate(
    values: CreateResidentInput,
    photo?: File | null,
  ) {
    try {
      await updateResident.mutateAsync({
        id: tenantId,
        input: values,
      });
      if (photo) {
        await uploadPhoto.mutateAsync({ residentId: tenantId, file: photo });
      } else if (photo === null && tenant?.profile.photoUrl) {
        await deletePhoto.mutateAsync(tenantId);
      }
      notifyTransactionSuccess(
        'Tenant updated',
        `${values.firstName} ${values.lastName}’s profile was saved.`,
      );
      setEditOpen(false);
    } catch (error) {
      notifyTransactionError(
        'Could not update tenant',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-32 rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-6 py-12 text-center dark:border-slate-700">
        <p className="text-slate-600 dark:text-slate-400">Tenant not found.</p>
        <Link
          href="/dashboard/properties/tenancy/tenants"
          className="mt-4 inline-block"
        >
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to tenants
          </Button>
        </Link>
      </div>
    );
  }

  const profile = tenant.profile;
  const name = residentDisplayName(tenant);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const origin =
    [profile.stateOfOrigin, profile.lga].filter(Boolean).join(', ') || '—';

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/properties/tenancy/tenants"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        All tenants
      </Link>

      <Card>
        <CardBody className="p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            {resolveTenantPhotoUrl(profile.photoUrl) ? (
              <img
                src={resolveTenantPhotoUrl(profile.photoUrl) ?? ''}
                alt={name}
                className="h-16 w-16 shrink-0 rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {initials || '?'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
                    {name}
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    {titleLabel(profile.title)}
                    {profile.occupation ? ` · ${profile.occupation}` : ''}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge tone="gray">{origin}</Badge>
                    <Badge tone={tenant.activeLeases > 0 ? 'green' : 'gray'}>
                      {tenant.activeLeases} active lease
                      {tenant.activeLeases === 1 ? '' : 's'}
                    </Badge>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => setEditOpen(true)}>
                    <Pencil className="h-4 w-4" />
                    Edit profile
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setReminderOpen(true)}
                    disabled={!leases.length}
                  >
                    <Bell className="h-4 w-4" />
                    Send reminder
                  </Button>
                </div>
              </div>

              <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {tenant.phone ? (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>{tenant.phone}</span>
                  </div>
                ) : null}
                {tenant.alternatePhone ? (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>{tenant.alternatePhone}</span>
                    <span className="text-xs text-slate-500">(alt)</span>
                  </div>
                ) : null}
                {tenant.email ? (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span>{tenant.email}</span>
                  </div>
                ) : null}
              </dl>
            </div>
          </div>
        </CardBody>
      </Card>

      <TenantPortalAccessCard residentId={tenantId} />

      <TenantDocumentsCard residentId={tenantId} />

      <TenantMaintenanceCard residentId={tenantId} />

      <div className="grid gap-6 xl:grid-cols-2">
        <ProfileSection title="Personal information">
          <ProfileGrid>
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
            <ProfileField
              label="State of origin"
              value={displayValue(profile.stateOfOrigin)}
            />
            <ProfileField
              label="LGA of origin"
              value={displayValue(profile.lga)}
            />
            <ProfileField
              label="Number of occupants"
              value={displayValue(profile.numberOfOccupants)}
            />
          </ProfileGrid>
        </ProfileSection>

        <ProfileSection title="Residential address">
          <ProfileGrid>
            <ProfileField
              label="Residential address"
              value={displayValue(profile.currentAddress)}
              className="sm:col-span-2 lg:col-span-3"
            />
            <ProfileField
              label="City / town"
              value={displayValue(profile.currentCity)}
            />
            <ProfileField
              label="State"
              value={displayValue(profile.currentState)}
            />
          </ProfileGrid>
        </ProfileSection>

        <ProfileSection title="Identification">
          <ProfileGrid>
            <ProfileField label="ID type" value={idTypeLabel(profile.idType)} />
            <ProfileField
              label="ID number"
              value={displayValue(profile.idNumber)}
            />
          </ProfileGrid>
        </ProfileSection>

        <ProfileSection title="Work details">
          <ProfileGrid>
            <ProfileField
              label="Occupation"
              value={displayValue(profile.occupation)}
            />
            <ProfileField
              label="Employer / business"
              value={displayValue(profile.employerName)}
            />
            <ProfileField
              label="Employer address"
              value={displayValue(profile.employerAddress)}
              className="sm:col-span-2"
            />
            <ProfileField
              label="Monthly income"
              value={
                profile.monthlyIncome != null
                  ? formatCurrency(profile.monthlyIncome)
                  : '—'
              }
            />
          </ProfileGrid>
        </ProfileSection>

        <ProfileSection title="Next of kin">
          <ContactPersonBlock
            person={profile.nextOfKin}
            emptyLabel="No next of kin recorded."
          />
        </ProfileSection>

        <ProfileSection title="Emergency contact">
          <ContactPersonBlock
            person={profile.emergencyContact}
            emptyLabel="No emergency contact recorded."
          />
        </ProfileSection>

        <ProfileSection title="Previous landlord">
          {profile.previousLandlord?.fullName?.trim() ? (
            <ProfileGrid>
              <ProfileField
                label="Landlord name"
                value={displayValue(profile.previousLandlord.fullName)}
              />
              <ProfileField
                label="Phone"
                value={displayValue(profile.previousLandlord.phone)}
              />
              <ProfileField
                label="Property address"
                value={displayValue(profile.previousLandlord.address)}
                className="sm:col-span-2 lg:col-span-3"
              />
            </ProfileGrid>
          ) : (
            <p className="text-sm text-slate-500">
              No previous landlord recorded.
            </p>
          )}
        </ProfileSection>

        <ProfileSection title="Guarantor">
          {profile.guarantor?.fullName?.trim() ? (
            <ProfileGrid>
              <ProfileField
                label="Full name"
                value={displayValue(profile.guarantor.fullName)}
              />
              <ProfileField
                label="Phone"
                value={displayValue(profile.guarantor.phone)}
              />
              <ProfileField
                label="Occupation"
                value={displayValue(profile.guarantor.occupation)}
              />
              <ProfileField
                label="Address"
                value={displayValue(profile.guarantor.address)}
                className="sm:col-span-2 lg:col-span-3"
              />
            </ProfileGrid>
          ) : (
            <p className="text-sm text-slate-500">No guarantor recorded.</p>
          )}
        </ProfileSection>
      </div>

      <Card>
        <CardHeader
          title={selectedLease ? 'Lease invoice' : 'Lease agreements'}
          description={
            selectedLease
              ? 'Full charge breakdown and payments for this lease. Download one receipt for everything.'
              : 'All leases for this tenant, including cancelled and terminated. Select a unit to open the invoice.'
          }
        />
        <CardBody className="p-0">
          {selectedLease ? (
            <LeaseInvoicePanel
              lease={selectedLease}
              onBack={() => setSelectedLeaseId(null)}
              onRecordPayment={setPaymentLease}
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Unit</Th>
                  <Th>Term</Th>
                  <Th>Annual rent</Th>
                  <Th>Paid</Th>
                  <Th>Balance</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Open</Th>
                </tr>
              </thead>
              <tbody>
                {leasesLoading ? (
                  <EmptyRow colSpan={8} message="Loading leases…" />
                ) : !leases.length ? (
                  <EmptyRow colSpan={8} message="No leases for this tenant." />
                ) : (
                  leases.map((lease, index) => (
                    <tr
                      key={lease.id}
                      className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      onClick={() => setSelectedLeaseId(lease.id)}
                    >
                      <SerialTd
                        index={index}
                        page={1}
                        pageSize={leases.length}
                      />
                      <Td className="font-medium">{lease.unitNumber}</Td>
                      <Td>
                        <div>{formatLeaseDate(lease.startDate)}</div>
                        <div className="text-xs text-slate-500">
                          to {formatLeaseDate(lease.endDate)}
                        </div>
                      </Td>
                      <Td>{formatLeaseAmount(lease.rentAmount)}</Td>
                      <Td>{formatLeaseAmount(lease.amountPaid)}</Td>
                      <Td>{formatLeaseAmount(lease.balanceDue)}</Td>
                      <Td>
                        <LeaseStatusBadge status={lease.status} />
                      </Td>
                      <Td className="text-right">
                        <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-600">
                          Invoice
                          <ChevronRight className="h-4 w-4" />
                        </span>
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          )}
        </CardBody>
      </Card>

      <RecordLeasePaymentDialog
        lease={paymentLease}
        open={Boolean(paymentLease)}
        onOpenChange={(open) => {
          if (!open) setPaymentLease(null);
        }}
      />
      <SendTenantReminderDialog
        residentId={tenant.id}
        tenantName={name}
        leases={leases}
        open={reminderOpen}
        onOpenChange={setReminderOpen}
      />
      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit tenant profile"
        description="Update personal details, KYC, employment, and references."
        size="xl"
        className="max-w-4xl"
      >
        <TenantRegistrationForm
          key={tenant.id}
          initialValues={residentDtoToRegistrationForm(tenant)}
          existingPhotoUrl={tenant.profile.photoUrl}
          onSubmit={handleUpdate}
          isSubmitting={
            updateResident.isPending ||
            uploadPhoto.isPending ||
            deletePhoto.isPending
          }
          onCancel={() => setEditOpen(false)}
          submitLabel="Save changes"
          submittingLabel="Saving…"
        />
      </Dialog>
    </div>
  );
}
