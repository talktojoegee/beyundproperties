'use client';

import {
  useCrmContacts,
  useProperties,
  useProperty,
  useSubmitPropertyAllocationRequest,
  useSubmitPropertyTransferRequest,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  allocatePropertyContactsSchema,
  createPropertyOwnershipTransferRequestSchema,
} from '@saas/validation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  Input,
  Label,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Textarea,
  Th,
  cn,
} from '@saas/ui';
import {
  PropertyAllocationDocumentsFields,
  type AllocationDocumentRow,
} from './property-allocation-documents-fields';
import { PropertyListingPropertyPreview } from './property-listing-property-preview';
import { PropertyOwnershipOverviewPanel } from './property-ownership-overview-panel';
import { formatContactName, getContactTypeAccent } from '../../lib/crm-utils';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRightLeft,
  Plus,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ZodError } from 'zod';

const MAX_OWNERSHIP_PCT = 100;

export { PropertyOwnershipOverviewPanel } from './property-ownership-overview-panel';
export { PropertyOwnersDirectory as PropertyOwnersPanel } from './property-owners-directory';
export { PropertyOwnershipRecordsGrouped as PropertyOwnershipRecordsPanel } from './property-ownership-records-grouped';
export { PropertyOwnershipRecordsAll } from './property-ownership-records-all';

export function PropertyAllocationPanel() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [propertyId, setPropertyId] = useState('');
  const [notes, setNotes] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [selectedContacts, setSelectedContacts] = useState<
    Record<string, number>
  >({});
  const [documentRows, setDocumentRows] = useState<AllocationDocumentRow[]>([]);

  const allocate = useSubmitPropertyAllocationRequest();
  const { data: properties } = useProperties({ page: 1, limit: 100 });
  const { data: selectedProperty, isLoading: propertyLoading } =
    useProperty(propertyId);
  const { data: contacts, isLoading: contactsLoading } = useCrmContacts({
    page: 1,
    limit: 100,
    search: contactSearch || undefined,
  });

  const propertyOptions = useMemo(
    () =>
      (properties?.data ?? []).map((property) => ({
        value: property.id,
        label: property.propertyCode
          ? `${property.name} (${property.propertyCode})`
          : property.name,
      })),
    [properties?.data],
  );

  const selectedContactIds = Object.keys(selectedContacts);
  const busy = allocate.isPending;
  const totalOwnership = selectedContactIds.reduce(
    (sum, contactId) => sum + (selectedContacts[contactId] ?? 0),
    0,
  );

  const totalExistingOwnership = useMemo(() => {
    if (!selectedProperty?.owners?.length) {
      return 0;
    }
    return selectedProperty.owners.reduce(
      (sum, owner) => sum + (Number.parseFloat(owner.ownershipPct) || 0),
      0,
    );
  }, [selectedProperty?.owners]);

  const isFullyAllocated = totalExistingOwnership >= MAX_OWNERSHIP_PCT - 0.01;

  const existingOtherOwnership = useMemo(() => {
    if (!selectedProperty?.owners?.length || isFullyAllocated) {
      return isFullyAllocated ? MAX_OWNERSHIP_PCT : 0;
    }
    const selectedIds = new Set(selectedContactIds);
    return selectedProperty.owners
      .filter(
        (owner) => !owner.contactId || !selectedIds.has(owner.contactId),
      )
      .reduce(
        (sum, owner) => sum + (Number.parseFloat(owner.ownershipPct) || 0),
        0,
      );
  }, [selectedProperty?.owners, selectedContactIds, isFullyAllocated]);

  const maxBatchOwnership = Math.max(0, MAX_OWNERSHIP_PCT - existingOtherOwnership);
  const ownershipExceedsLimit = totalOwnership > maxBatchOwnership;

  useEffect(() => {
    if (isFullyAllocated) {
      setSelectedContacts({});
    }
  }, [isFullyAllocated, propertyId]);

  useEffect(() => {
    setSelectedContacts((current) => {
      const ids = Object.keys(current);
      if (!ids.length) {
        return current;
      }

      const next: Record<string, number> = {};
      let running = 0;
      for (const id of ids) {
        const maxAllowed = Math.max(0, maxBatchOwnership - running);
        const clamped = Math.min(current[id] ?? 0, maxAllowed);
        next[id] = clamped;
        running += clamped;
      }
      return next;
    });
  }, [propertyId, maxBatchOwnership]);

  function toggleContact(contactId: string) {
    setSelectedContacts((current) => {
      if (current[contactId] !== undefined) {
        const next = { ...current };
        delete next[contactId];
        return next;
      }

      const currentTotal = Object.values(current).reduce(
        (sum, pct) => sum + pct,
        0,
      );
      const remaining = Math.max(0, maxBatchOwnership - currentTotal);
      if (remaining <= 0) {
        return current;
      }

      const defaultPct =
        Object.keys(current).length === 0
          ? Math.min(MAX_OWNERSHIP_PCT, maxBatchOwnership)
          : remaining;
      return { ...current, [contactId]: defaultPct };
    });
  }

  function updateContactPct(contactId: string, ownershipPct: number) {
    setSelectedContacts((current) => {
      const othersTotal = Object.entries(current)
        .filter(([id]) => id !== contactId)
        .reduce((sum, [, pct]) => sum + pct, 0);
      const maxAllowed = Math.max(0, maxBatchOwnership - othersTotal);
      const clamped = Math.min(Math.max(0, ownershipPct), maxAllowed);
      return { ...current, [contactId]: clamped };
    });
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const allocations = selectedContactIds.map((contactId) => ({
      contactId,
      ownershipPct: selectedContacts[contactId] ?? 0,
    }));

    const completedDocuments = documentRows.filter(
      (row) => row.documentType && row.file,
    );
    const incompleteDocuments = documentRows.filter(
      (row) => (row.documentType && !row.file) || (!row.documentType && row.file),
    );

    if (incompleteDocuments.length > 0) {
      setError('Each supporting document needs both a type and a file.');
      return;
    }

    if (isFullyAllocated) {
      setError(
        'This property is fully allocated (100%). No additional ownership can be assigned.',
      );
      return;
    }

    if (ownershipExceedsLimit) {
      setError(
        existingOtherOwnership > 0
          ? `Total ownership cannot exceed 100%. Other owners already hold ${existingOtherOwnership.toFixed(2)}%, leaving ${maxBatchOwnership.toFixed(2)}% available.`
          : 'Total ownership percentage cannot exceed 100%.',
      );
      return;
    }

    try {
      const payload = allocatePropertyContactsSchema.parse({
        propertyId,
        allocations,
        notes: notes.trim() || undefined,
      });

      await allocate.mutateAsync({
        payload,
        files: completedDocuments.map((row) => row.file as File),
        documentTypes: completedDocuments.map((row) => row.documentType),
      });

      setSuccess(
        `Allocation request submitted for ${allocations.length} contact${allocations.length === 1 ? '' : 's'}. Pending approval.`,
      );
      setPropertyId('');
      setNotes('');
      setSelectedContacts({});
      setDocumentRows([]);
      setContactSearch('');
    } catch (err) {
      if (err instanceof ZodError) {
        setError(err.errors[0]?.message ?? 'Invalid allocation data.');
        return;
      }
      setError(
        err instanceof ApiError ? err.message : 'Failed to submit allocation request.',
      );
    }
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 p-6 text-white shadow-xl shadow-brand-600/25 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-brand-400/20 blur-2xl" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-brand-100">
              <Sparkles className="h-5 w-5" />
              <span className="text-sm font-medium uppercase tracking-wide">
                New allocation
              </span>
            </div>
            <h2 className="text-2xl font-bold sm:text-3xl">
              Allocate property ownership
            </h2>
            <p className="mt-2 max-w-xl text-sm text-brand-100/90">
              Select a property, choose CRM contacts, attach documents, and
              submit for approval. Owners are created automatically from contacts.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm">
              <p className="text-xs uppercase tracking-wide text-brand-100">
                Selected
              </p>
              <p className="text-2xl font-bold tabular-nums">
                {selectedContactIds.length}
              </p>
            </div>
            <div className="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm">
              <p className="text-xs uppercase tracking-wide text-brand-100">
                Total share
              </p>
              <p
                className={cn(
                  'text-2xl font-bold tabular-nums',
                  ownershipExceedsLimit && 'text-rose-200',
                )}
              >
                {totalOwnership.toFixed(1)}%
              </p>
            </div>
            <div className="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm">
              <p className="text-xs uppercase tracking-wide text-brand-100">
                Available
              </p>
              <p className="text-2xl font-bold tabular-nums">
                {maxBatchOwnership.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
      <Card className="overflow-hidden border-brand-200/60 shadow-lg dark:border-brand-500/20">
        <CardHeader
          title="Allocation details"
          description="Select a property, choose CRM contacts to allocate, and attach supporting ownership documents."
        />
        <CardBody>
          <form onSubmit={onSubmit} className="space-y-6">
            <div className="space-y-1.5">
              <Label>Property</Label>
              <SearchableSelect
                options={propertyOptions}
                value={propertyId}
                onChange={setPropertyId}
                placeholder="Select property"
                disabled={busy}
              />
            </div>

            {propertyId && isFullyAllocated ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100">
                This property is fully allocated ({totalExistingOwnership.toFixed(2)}%).
                No additional ownership can be assigned. Use transfer of ownership
                or request removal of an existing owner before allocating again.
              </div>
            ) : null}

            <div
              className={cn(
                'overflow-hidden rounded-2xl border border-brand-200/60 bg-gradient-to-br from-brand-50/30 to-brand-50/10 dark:border-brand-500/20 dark:from-brand-950/20 dark:to-brand-950/10',
                isFullyAllocated && 'pointer-events-none opacity-60',
              )}
            >
              <div className="border-b border-brand-200/60 bg-gradient-to-r from-brand-500/10 to-brand-500/5 px-4 py-3 dark:border-brand-500/20">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-brand-600" />
                  <Label>CRM contacts</Label>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Select one or more contacts. Owners are created automatically
                  from CRM when needed.
                </p>
              </div>
              <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="search"
                    placeholder="Search by name, email, phone, or company…"
                    value={contactSearch}
                    onChange={(event) => setContactSearch(event.target.value)}
                    className="pl-9"
                    disabled={busy}
                  />
                </div>
              </div>

              {contactsLoading ? (
                <p className="p-4 text-sm text-slate-500">Loading contacts…</p>
              ) : !contacts?.data.length ? (
                <p className="p-4 text-sm text-slate-500">No contacts found.</p>
              ) : (
                <div className="max-h-80 overflow-y-auto">
                  <Table>
                    <thead className="sticky top-0 z-10 bg-white/90 backdrop-blur dark:bg-slate-900/90">
                      <tr>
                        <Th className="w-10" />
                        <Th>Contact</Th>
                        <Th>Type</Th>
                        <Th className="w-40">Ownership %</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {contacts.data.map((contact) => {
                        const isSelected =
                          selectedContacts[contact.id] !== undefined;
                        const remainingCapacity =
                          maxBatchOwnership - totalOwnership;
                        const cannotAddMore =
                          !isSelected && remainingCapacity <= 0;
                        const accent = getContactTypeAccent(contact.type);
                        const initials = formatContactName(
                          contact.firstName,
                          contact.lastName,
                        )
                          .split(' ')
                          .filter(Boolean)
                          .map((part) => part[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase();

                        return (
                          <tr
                            key={contact.id}
                            className={cn(
                              isSelected &&
                                'bg-gradient-to-r from-brand-50/70 to-transparent dark:from-brand-950/25',
                            )}
                          >
                            <Td>
                              <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-slate-300 text-brand-600"
                                checked={isSelected}
                                disabled={busy || cannotAddMore}
                                onChange={() => toggleContact(contact.id)}
                              />
                            </Td>
                            <Td>
                              <div className="flex min-w-0 items-start gap-3">
                                <span
                                  className={cn(
                                    'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm',
                                    accent.avatar,
                                  )}
                                >
                                  {initials || '?'}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                                    {formatContactName(
                                      contact.firstName,
                                      contact.lastName,
                                    )}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-slate-500">
                                    {[contact.email, contact.phone, contact.company]
                                      .filter(Boolean)
                                      .join(' · ') || 'No contact details'}
                                  </p>
                                </div>
                              </div>
                            </Td>
                            <Td>
                              <Badge tone={accent.badge} className="capitalize">
                                {contact.type}
                              </Badge>
                            </Td>
                            <Td>
                              {isSelected ? (
                                <Input
                                  label=" "
                                  type="number"
                                  min={0}
                                  max={100}
                                  step="0.01"
                                  value={selectedContacts[contact.id] ?? 0}
                                  disabled={busy}
                                  onChange={(event) =>
                                    updateContactPct(
                                      contact.id,
                                      Number.parseFloat(event.target.value) || 0,
                                    )
                                  }
                                />
                              ) : (
                                <span className="text-sm text-slate-400">—</span>
                              )}
                            </Td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>
              )}

              {selectedContactIds.length > 0 ? (
                <div
                  className={cn(
                    'border-t border-slate-200 px-4 py-2.5 text-xs dark:border-slate-700',
                    ownershipExceedsLimit
                      ? 'bg-rose-50/80 text-rose-700 dark:bg-rose-950/30'
                      : 'bg-slate-50/50 text-slate-500 dark:bg-slate-900/30',
                  )}
                >
                  {selectedContactIds.length} selected · Total ownership{' '}
                  <span
                    className={cn(
                      'font-medium',
                      ownershipExceedsLimit
                        ? 'text-rose-700'
                        : 'text-slate-700 dark:text-slate-300',
                    )}
                  >
                    {totalOwnership.toFixed(2)}%
                  </span>
                  {existingOtherOwnership > 0 ? (
                    <span>
                      {' '}
                      · {existingOtherOwnership.toFixed(2)}% already held by
                      other owners ({maxBatchOwnership.toFixed(2)}% available)
                    </span>
                  ) : null}
                  {ownershipExceedsLimit ? (
                    <span className="mt-1 block font-medium">
                      Total ownership cannot exceed 100%.
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="allocation-notes">Notes</Label>
              <Textarea
                id="allocation-notes"
                rows={3}
                disabled={busy}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Add context, follow-up dates, or budget details…"
              />
            </div>

            <PropertyAllocationDocumentsFields
              rows={documentRows}
              onChange={setDocumentRows}
              disabled={busy}
            />

            {error ? (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            ) : null}
            {success ? (
              <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {success}
              </div>
            ) : null}

            <Button
              type="submit"
              loading={busy}
              disabled={
                !propertyId ||
                isFullyAllocated ||
                selectedContactIds.length === 0 ||
                ownershipExceedsLimit
              }
            >
              <Plus className="h-4 w-4" />
              Submit for approval
            </Button>
          </form>
        </CardBody>
      </Card>

      <PropertyListingPropertyPreview
        property={selectedProperty}
        isLoading={Boolean(propertyId) && propertyLoading}
      />
      </div>
    </div>
  );
}

export function PropertyOwnershipTransferPanel() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [recipientSearch, setRecipientSearch] = useState('');
  const transfer = useSubmitPropertyTransferRequest();
  const { data: properties } = useProperties({ page: 1, limit: 100 });
  const { data: contacts, isLoading: contactsLoading } = useCrmContacts({
    page: 1,
    limit: 100,
    search: recipientSearch || undefined,
  });

  const propertyOptions = useMemo(
    () =>
      (properties?.data ?? []).map((property) => ({
        value: property.id,
        label: property.propertyCode
          ? `${property.name} (${property.propertyCode})`
          : property.name,
      })),
    [properties?.data],
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createPropertyOwnershipTransferRequestSchema),
  });

  const propertyId = watch('propertyId');
  const fromOwnerId = watch('fromOwnerId');
  const toContactId = watch('toContactId');
  const { data: selectedProperty, isLoading: propertyLoading } =
    useProperty(propertyId ?? '');

  const propertyOwnerOptions = useMemo(
    () =>
      (selectedProperty?.owners ?? []).map((owner) => ({
        value: owner.id,
        label: `${owner.firstName} ${owner.lastName} (${owner.ownershipPct}%)`,
      })),
    [selectedProperty?.owners],
  );

  const fromOwner = useMemo(
    () => selectedProperty?.owners?.find((item) => item.id === fromOwnerId),
    [fromOwnerId, selectedProperty?.owners],
  );

  const fromOwnerContactId = fromOwner?.contactId ?? null;

  const recipientOptions = useMemo(
    () =>
      (contacts?.data ?? [])
        .filter((contact) => {
          if (fromOwnerContactId && contact.id === fromOwnerContactId) {
            return false;
          }
          if (
            fromOwner?.email &&
            contact.email &&
            contact.email.toLowerCase() === fromOwner.email.toLowerCase()
          ) {
            return false;
          }
          return true;
        })
        .map((contact) => ({
          value: contact.id,
          label: formatContactName(contact.firstName, contact.lastName),
          description: [contact.company, contact.email, contact.phone]
            .filter(Boolean)
            .join(' · '),
        })),
    [contacts?.data, fromOwner, fromOwnerContactId],
  );

  const fromOwnerShare = useMemo(() => {
    const owner = selectedProperty?.owners?.find((o) => o.id === fromOwnerId);
    return owner ? Number.parseFloat(owner.ownershipPct) : null;
  }, [fromOwnerId, selectedProperty?.owners]);

  const busy = isSubmitting || transfer.isPending;

  useEffect(() => {
    setValue('fromOwnerId', '');
    setValue('toContactId', '');
    setRecipientSearch('');
  }, [propertyId, setValue]);

  useEffect(() => {
    setValue('toContactId', '');
  }, [fromOwnerId, setValue]);

  async function onSubmit(
    values: ReturnType<typeof createPropertyOwnershipTransferRequestSchema.parse>,
  ) {
    setError(null);
    setSuccess(null);
    try {
      await transfer.mutateAsync(values);
      setSuccess(
        'Transfer request submitted successfully. Ownership will change after approval.',
      );
      reset();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to submit transfer request.',
      );
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader
          title="Transfer of ownership"
          description="Move a percentage share from one owner to another CRM contact. Transfers require approval before they take effect."
        />
        <CardBody>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Property</Label>
              <SearchableSelect
                options={propertyOptions}
                value={propertyId ?? ''}
                onChange={(value) => setValue('propertyId', value)}
                disabled={busy}
              />
            </div>
            <div className="space-y-1.5">
              <Label>From owner</Label>
              <SearchableSelect
                options={propertyOwnerOptions}
                value={fromOwnerId ?? ''}
                onChange={(value) => setValue('fromOwnerId', value)}
                disabled={busy || !propertyId}
              />
              {!propertyId ? (
                <p className="text-xs text-slate-500">Select a property first</p>
              ) : null}
              {fromOwnerShare != null ? (
                <p className="text-xs text-slate-500">
                  Current share: {fromOwnerShare.toFixed(2)}%
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>To owner</Label>
              <Input
                label="Search contacts"
                placeholder="Search by name, email, phone, or company…"
                value={recipientSearch}
                onChange={(event) => setRecipientSearch(event.target.value)}
                disabled={busy || !fromOwnerId}
              />
              <SearchableSelect
                options={recipientOptions}
                value={toContactId ?? ''}
                onChange={(value) => setValue('toContactId', value)}
                disabled={busy || !fromOwnerId || contactsLoading}
                placeholder="Select a CRM contact"
                searchPlaceholder="Search contacts…"
                emptyMessage={
                  contactsLoading
                    ? 'Loading contacts…'
                    : 'No contacts available'
                }
              />
              {!fromOwnerId ? (
                <p className="text-xs text-slate-500">
                  Select the source owner first
                </p>
              ) : recipientOptions.length === 0 && !contactsLoading ? (
                <p className="text-xs text-slate-500">
                  No other CRM contacts available for transfer.
                </p>
              ) : (
                <p className="text-xs text-slate-500">
                  Choose a CRM contact to receive the ownership share. The
                  current owner is excluded.
                </p>
              )}
              {errors.toContactId ? (
                <p className="text-xs text-red-600">
                  {errors.toContactId.message}
                </p>
              ) : null}
            </div>
            <Input
              label="Transfer %"
              type="number"
              min={0.01}
              step="0.01"
              disabled={busy || !fromOwnerId}
              error={errors.ownershipPct?.message}
              {...register('ownershipPct', {
                valueAsNumber: true,
                validate: (value) => {
                  if (fromOwnerShare == null) return true;
                  if (typeof value !== 'number' || Number.isNaN(value)) {
                    return 'Enter a valid transfer percentage.';
                  }
                  if (value <= 0) return 'Transfer percentage must be greater than 0%.';
                  if (value > fromOwnerShare) {
                    return `Transfer percentage must be ${fromOwnerShare.toFixed(2)}% or less (the current owner share).`;
                  }
                  return true;
                },
              })}
            />
            {fromOwnerShare != null ? (
              <p className="text-xs text-slate-500">
                Max transferable: <span className="font-medium">{fromOwnerShare.toFixed(2)}%</span>
              </p>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="transfer-notes">Notes</Label>
              <Textarea
                id="transfer-notes"
                rows={3}
                disabled={busy}
                {...register('notes')}
              />
            </div>
            <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
              This submits a pending transfer request. An approver must review
              and approve it before ownership changes.
            </div>
            {error && (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            )}
            {success && (
              <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {success}
              </div>
            )}
            <Button type="submit" loading={busy} disabled={!propertyId || !fromOwnerId}>
              <ArrowRightLeft className="h-4 w-4" />
              Submit transfer for approval
            </Button>
          </form>
        </CardBody>
      </Card>

      <PropertyListingPropertyPreview
        property={selectedProperty}
        isLoading={Boolean(propertyId) && propertyLoading}
      />
    </div>
  );
}
