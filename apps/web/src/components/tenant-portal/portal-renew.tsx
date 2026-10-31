'use client';

import {
  useRequestLeaseRenewal,
  useTenantPortalHome,
  useTenantPortalRenewals,
} from '../../lib/tenant-portal';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  SearchableSelect,
  Table,
  Td,
  Th,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { FormEvent, useState } from 'react';
import { formatLeaseDate } from '../properties/tenancy/tenancy-shared';

const TERM_OPTIONS = [
  { value: '6', label: '6 months' },
  { value: '12', label: '12 months' },
  { value: '24', label: '24 months' },
];

function statusTone(status: string): 'gray' | 'green' | 'amber' | 'red' {
  switch (status) {
    case 'approved':
      return 'green';
    case 'pending':
      return 'amber';
    case 'declined':
      return 'red';
    default:
      return 'gray';
  }
}

export function TenantPortalRenewPage() {
  const { data: home, isLoading: homeLoading } = useTenantPortalHome();
  const { data: requests, isLoading } = useTenantPortalRenewals();
  const requestRenewal = useRequestLeaseRenewal();
  const [term, setTerm] = useState('12');
  const [message, setMessage] = useState('');

  const lease = home?.lease;
  const pending = home?.pendingRenewal;
  const canRequest = lease?.status === 'active' && !pending;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!lease) return;
    try {
      await requestRenewal.mutateAsync({
        leaseId: lease.id,
        requestedTermMonths: Number(term),
        message: message.trim() || undefined,
      });
      notifyTransactionSuccess(
        'Renewal requested',
        'Your property manager will review this and extend the lease if approved.',
      );
      setMessage('');
    } catch (error) {
      notifyTransactionError(
        'Could not submit renewal',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  if (homeLoading) {
    return (
      <div className="h-48 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
          Renew lease
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Ask your property manager to extend the current occupancy. Rent and
          terms stay as agreed unless they contact you with a variation.
        </p>
      </div>

      <Card>
        <CardHeader title="Current term" />
        <CardBody className="space-y-1 text-sm">
          {lease ? (
            <>
              <p>
                {lease.propertyName} · Unit {lease.unitNumber}
              </p>
              <p className="text-slate-500">
                Ends {formatLeaseDate(lease.endDate)}
                {lease.daysRemaining != null
                  ? ` · ${lease.daysRemaining} day${lease.daysRemaining === 1 ? '' : 's'} remaining`
                  : ''}
              </p>
            </>
          ) : (
            <p className="text-slate-500">No active lease to renew.</p>
          )}
        </CardBody>
      </Card>

      {pending ? (
        <Card>
          <CardBody className="p-5">
            <Badge tone="amber">Pending review</Badge>
            <p className="mt-3 font-medium text-slate-900 dark:text-slate-100">
              {`${pending.requestedTermMonths}-month extension requested`}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Submitted {formatLeaseDate(pending.createdAt.slice(0, 10))}. You
              cannot send another request until this one is reviewed.
            </p>
          </CardBody>
        </Card>
      ) : null}

      {canRequest ? (
        <Card>
          <CardHeader title="Request an extension" />
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-4">
              <SearchableSelect
                label="New term"
                value={term}
                onChange={setTerm}
                options={TERM_OPTIONS}
              />
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Note to property manager (optional)
                </span>
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows={4}
                  maxLength={2000}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-none focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950"
                  placeholder="e.g. Happy to continue on the same rent for another year."
                />
              </label>
              <p className="text-xs text-slate-500">
                Approval extends the existing lease rather than creating a new
                agreement. Your manager may still issue a fresh contract if
                terms change.
              </p>
              <Button type="submit" disabled={requestRenewal.isPending}>
                {requestRenewal.isPending
                  ? 'Submitting…'
                  : 'Submit renewal request'}
              </Button>
            </form>
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Request history" />
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <Th>Submitted</Th>
                <Th>Term</Th>
                <Th>Status</Th>
                <Th>Manager note</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={4} message="Loading requests…" />
              ) : !requests?.length ? (
                <EmptyRow colSpan={4} message="No renewal requests yet." />
              ) : (
                requests.map((row) => (
                  <tr key={row.id}>
                    <Td>{formatLeaseDate(row.createdAt.slice(0, 10))}</Td>
                    <Td>{row.requestedTermMonths} months</Td>
                    <Td>
                      <Badge
                        tone={statusTone(row.status)}
                        className="capitalize"
                      >
                        {row.status}
                      </Badge>
                    </Td>
                    <Td>{row.reviewNote || '—'}</Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
