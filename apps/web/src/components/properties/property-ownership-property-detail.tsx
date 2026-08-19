'use client';

import {
  useProperty,
  useSubmitPropertyDeallocationRequest,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  Label,
  Textarea,
} from '@saas/ui';
import { ArrowLeft, ShieldAlert, User } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PropertyListingPropertyPreview } from './property-listing-property-preview';
import { PropertyOwnershipAllocationLog } from './property-ownership-allocation-log';
import { PropertyOwnershipDocumentsPanel } from './property-ownership-documents-panel';

export function PropertyOwnershipPropertyDetail({
  propertyId,
}: {
  propertyId: string;
}) {
  const { data: property, isLoading } = useProperty(propertyId);
  const deallocate = useSubmitPropertyDeallocationRequest();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingOwner, setPendingOwner] = useState<{
    ownerId: string;
    ownerName: string;
  } | null>(null);
  const [notes, setNotes] = useState('');

  async function submitDeallocationRequest() {
    if (!pendingOwner) return;
    setError(null);
    setSuccess(null);
    try {
      await deallocate.mutateAsync({
        propertyId,
        ownerId: pendingOwner.ownerId,
        notes: notes.trim() || undefined,
      });
      setSuccess(
        `Deallocation request submitted for ${pendingOwner.ownerName}. An approver must review it before the record is removed.`,
      );
      setPendingOwner(null);
      setNotes('');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to submit deallocation request.',
      );
    }
  }

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-10 w-48 rounded-lg bg-slate-100 dark:bg-slate-800" />
        <div className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
        <p className="text-slate-600">Property not found.</p>
        <Link
          href="/dashboard/properties/ownership-records"
          className="mt-4 inline-block"
        >
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to records
          </Button>
        </Link>
      </div>
    );
  }

  const totalPct = (property.owners ?? []).reduce(
    (sum, owner) => sum + (Number.parseFloat(owner.ownershipPct) || 0),
    0,
  );

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/properties/ownership-records"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        All ownership records
      </Link>

      <div className="grid gap-6 lg:grid-cols-2">
        <PropertyListingPropertyPreview property={property} isLoading={false} />

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Ownership breakdown"
              description={`${property.owners?.length ?? 0} owner${(property.owners?.length ?? 0) === 1 ? '' : 's'} · ${totalPct.toFixed(2)}% allocated`}
            />
            <CardBody className="space-y-4">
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

              {!property.owners?.length ? (
                <p className="text-sm text-slate-500">No owners allocated yet.</p>
              ) : (
                <ul className="space-y-3">
                  {property.owners.map((owner) => (
                    <li
                      key={owner.id}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-600">
                            <User className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/dashboard/properties/owners/${owner.id}`}
                              className="font-medium text-brand-600 hover:underline"
                            >
                              {owner.firstName} {owner.lastName}
                            </Link>
                            {owner.email ? (
                              <p className="text-xs text-slate-500">{owner.email}</p>
                            ) : null}
                          </div>
                        </div>
                        <Badge tone="brand">{owner.ownershipPct}%</Badge>
                      </div>
                      <div className="mt-3 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-amber-700 hover:bg-amber-50 dark:text-amber-400"
                          disabled={deallocate.isPending}
                          onClick={() => {
                            setError(null);
                            setSuccess(null);
                            setNotes('');
                            setPendingOwner({
                              ownerId: owner.id,
                              ownerName: `${owner.firstName} ${owner.lastName}`.trim(),
                            });
                          }}
                        >
                          <ShieldAlert className="h-4 w-4" />
                          Request removal
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                Ownership records cannot be deleted directly. Submit a removal
                request — it must be approved before the allocation is removed.
              </div>
            </CardBody>
          </Card>

          <PropertyOwnershipDocumentsPanel propertyId={propertyId} />
        </div>
      </div>

      <PropertyOwnershipAllocationLog propertyId={propertyId} />

      <Dialog
        open={Boolean(pendingOwner)}
        onClose={() => setPendingOwner(null)}
        title="Request ownership removal"
        description="This creates a pending deallocation request. An approver must review and approve it before the record is removed."
      >
        {pendingOwner ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Remove <strong>{pendingOwner.ownerName}</strong> from{' '}
              <strong>{property.name}</strong>?
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="deallocation-notes">Notes (optional)</Label>
              <Textarea
                id="deallocation-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Reason for removal request..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPendingOwner(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                loading={deallocate.isPending}
                onClick={submitDeallocationRequest}
              >
                Submit for approval
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
