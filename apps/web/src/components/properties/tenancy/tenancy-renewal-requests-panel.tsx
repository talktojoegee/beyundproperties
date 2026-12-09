'use client';

import {
  useLeaseRenewalRequests,
  useReviewLeaseRenewalRequest,
} from '@saas/hooks';
import { LeaseRenewalRequestDto } from '@saas/types';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  Table,
  Td,
  Th,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { useState } from 'react';
import { formatLeaseDate } from './tenancy-shared';

function statusTone(
  status: LeaseRenewalRequestDto['status'],
): 'gray' | 'green' | 'amber' | 'red' {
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

export function TenancyRenewalRequestsPanel() {
  const { data, isLoading } = useLeaseRenewalRequests();
  const review = useReviewLeaseRenewalRequest();
  const [note, setNote] = useState<Record<string, string>>({});

  const pending = (data ?? []).filter((row) => row.status === 'pending');
  const recent = (data ?? []).filter((row) => row.status !== 'pending');

  async function handleReview(
    requestId: string,
    decision: 'approve' | 'decline',
  ) {
    try {
      await review.mutateAsync({
        requestId,
        decision,
        input: { note: note[requestId]?.trim() || undefined },
      });
      notifyTransactionSuccess(
        decision === 'approve' ? 'Lease extended' : 'Renewal declined',
      );
    } catch (error) {
      notifyTransactionError(
        'Could not review request',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  return (
    <Card>
      <CardHeader
        title="Tenant portal requests"
        description="Tenants can ask to extend an active lease. Approving adds the requested months to the current end date."
      />
      <CardBody className="p-0">
        <Table>
          <thead>
            <tr>
              <Th>Tenant</Th>
              <Th>Unit</Th>
              <Th>Current end</Th>
              <Th>Term</Th>
              <Th>Note</Th>
              <Th>Status</Th>
              <Th className="text-right">Review</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={7} message="Loading renewal requests…" />
            ) : !pending.length && !recent.length ? (
              <EmptyRow
                colSpan={7}
                message="No renewal requests from the tenant portal yet."
              />
            ) : (
              [...pending, ...recent].map((row) => (
                <tr key={row.id}>
                  <Td>
                    <div className="font-medium">{row.residentName}</div>
                    <div className="text-xs text-slate-500">
                      {row.propertyName}
                    </div>
                  </Td>
                  <Td>{row.unitNumber}</Td>
                  <Td>{formatLeaseDate(row.currentEndDate)}</Td>
                  <Td>{row.requestedTermMonths} months</Td>
                  <Td className="max-w-[220px] truncate">
                    {row.message || '—'}
                  </Td>
                  <Td>
                    <Badge tone={statusTone(row.status)} className="capitalize">
                      {row.status}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    {row.status === 'pending' ? (
                      <div className="flex flex-col items-end gap-2">
                        <input
                          value={note[row.id] ?? ''}
                          onChange={(event) =>
                            setNote((current) => ({
                              ...current,
                              [row.id]: event.target.value,
                            }))
                          }
                          placeholder="Optional note"
                          className="w-40 rounded-md border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={review.isPending}
                            onClick={() => handleReview(row.id, 'approve')}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={review.isPending}
                            onClick={() => handleReview(row.id, 'decline')}
                          >
                            Decline
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">
                        {row.reviewNote || '—'}
                      </span>
                    )}
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </CardBody>
    </Card>
  );
}
