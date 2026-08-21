'use client';

import {
  downloadPropertyOwnershipDocument,
  useCancelPropertyOwnershipRequest,
  usePropertyOwnershipAuditLogs,
  usePropertyOwnershipOverview,
  usePropertyOwnershipRequest,
  usePropertyOwnershipRequests,
  useReviewPropertyOwnershipRequest,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ColorStatCard,
  EmptyRow,
  Input,
  Label,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Textarea,
  Th,
} from '@saas/ui';
import { Check, Download, Eye, FileText, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const REQUEST_STATUS_TONE: Record<
  string,
  'green' | 'blue' | 'amber' | 'red' | 'gray'
> = {
  pending: 'amber',
  approved: 'green',
  rejected: 'red',
  cancelled: 'gray',
};

const REQUEST_TYPE_LABEL: Record<string, string> = {
  allocation: 'Allocation',
  deallocation: 'Deallocation',
  update: 'Update',
  transfer: 'Transfer',
};

function formatRequestType(type: string) {
  return REQUEST_TYPE_LABEL[type] ?? type;
}

function formatActionLabel(action: string) {
  return action
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function PropertyOwnershipRequestsPanel({
  pendingOnly = false,
}: {
  pendingOnly?: boolean;
}) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const limit = 20;
  const { data: overview } = usePropertyOwnershipOverview();
  const { data, isLoading } = usePropertyOwnershipRequests({
    page,
    limit,
    status: status || undefined,
    pendingApprovals: pendingOnly,
  });

  const statusCounts = Object.fromEntries(
    (overview?.requestsByStatus ?? []).map((row) => [row.status, row.count]),
  ) as Record<string, number>;

  return (
    <Card>
      <CardHeader
        title={pendingOnly ? 'Pending approvals' : 'Ownership requests'}
        description={
          pendingOnly
            ? 'Review and approve or decline submitted allocation and deallocation requests.'
            : 'All ownership change requests including allocations, deallocations, and updates.'
        }
      />
      <CardBody className="space-y-4">
        {!pendingOnly ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ColorStatCard
              label="Pending"
              value={String(statusCounts.pending ?? 0)}
              hint="Awaiting review"
              color="amber"
            />
            <ColorStatCard
              label="Approved"
              value={String(statusCounts.approved ?? 0)}
              hint="Completed changes"
              color="emerald"
            />
            <ColorStatCard
              label="Rejected"
              value={String(statusCounts.rejected ?? 0)}
              hint="Declined requests"
              color="rose"
            />
            <ColorStatCard
              label="Cancelled"
              value={String(statusCounts.cancelled ?? 0)}
              hint="Withdrawn requests"
              color="gray"
            />
          </div>
        ) : null}

        {!pendingOnly ? (
          <div className="max-w-xs">
            <Label>Status</Label>
            <select
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        ) : null}

        {isLoading ? (
          <p className="text-sm text-slate-500">Loading requests…</p>
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Submitted</Th>
                  <Th>Type</Th>
                  <Th>Property</Th>
                  <Th>Status</Th>
                  <Th>Requested by</Th>
                  <Th>Docs</Th>
                  <Th className="w-24">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {!data?.data.length ? (
                  <EmptyRow
                    colSpan={8}
                    message={
                      pendingOnly
                        ? 'No pending approval requests.'
                        : 'No ownership requests yet.'
                    }
                  />
                ) : (
                  data.data.map((request, index) => (
                    <tr key={request.id}>
                      <SerialTd page={page} pageSize={limit} index={index} />
                      <Td>{new Date(request.createdAt).toLocaleString()}</Td>
                      <Td>{formatRequestType(request.requestType)}</Td>
                      <Td>
                        <div className="font-medium">
                          {request.propertyName}
                        </div>
                        {request.propertyCode ? (
                          <div className="text-xs text-slate-500">
                            {request.propertyCode}
                          </div>
                        ) : null}
                      </Td>
                      <Td>
                        <Badge
                          tone={REQUEST_STATUS_TONE[request.status] ?? 'gray'}
                        >
                          {request.status}
                        </Badge>
                      </Td>
                      <Td>{request.requestedBy}</Td>
                      <Td>{request.documentCount}</Td>
                      <Td>
                        <Link
                          href={`/dashboard/properties/allocation/requests/${request.id}`}
                        >
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="px-2"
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
            {data ? (
              <Pagination
                page={page}
                totalPages={data.meta.totalPages}
                total={data.meta.total}
                pageSize={limit}
                onPageChange={setPage}
              />
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}

export function PropertyOwnershipRequestDetailPanel({
  requestId,
}: {
  requestId: string;
}) {
  const { data: request, isLoading } = usePropertyOwnershipRequest(requestId);
  const review = useReviewPropertyOwnershipRequest();
  const cancel = useCancelPropertyOwnershipRequest();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const busy = review.isPending || cancel.isPending;

  async function handleReview(status: 'approved' | 'rejected') {
    setError(null);
    setSuccess(null);
    try {
      await review.mutateAsync({
        requestId,
        input: {
          status,
          rejectionReason:
            status === 'rejected'
              ? rejectionReason.trim() || undefined
              : undefined,
        },
      });
      setSuccess(
        status === 'approved'
          ? 'Request approved successfully.'
          : 'Request declined.',
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to review request.',
      );
    }
  }

  async function handleCancel() {
    if (!window.confirm('Cancel this pending request?')) return;
    setError(null);
    setSuccess(null);
    try {
      await cancel.mutateAsync(requestId);
      setSuccess('Request cancelled.');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to cancel request.',
      );
    }
  }

  async function handleDownload(documentId: string, fileName: string) {
    setDownloadingId(documentId);
    try {
      await downloadPropertyOwnershipDocument(documentId, fileName);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to download document.',
      );
    } finally {
      setDownloadingId(null);
    }
  }

  if (isLoading) {
    return <p className="text-sm text-slate-500">Loading request…</p>;
  }

  if (!request) {
    return <p className="text-sm text-red-600">Request not found.</p>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Request details"
          description={`${formatRequestType(request.requestType)} for ${request.propertyName}`}
          action={
            <Badge tone={REQUEST_STATUS_TONE[request.status] ?? 'gray'}>
              {request.status}
            </Badge>
          }
        />
        <CardBody className="space-y-4">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Property</dt>
              <dd className="font-medium">
                {request.propertyName}
                {request.propertyCode ? ` (${request.propertyCode})` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Requested by</dt>
              <dd className="font-medium">{request.requestedBy}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Submitted</dt>
              <dd>{new Date(request.createdAt).toLocaleString()}</dd>
            </div>
            {request.reviewedAt ? (
              <div>
                <dt className="text-xs text-slate-500">Reviewed</dt>
                <dd>
                  {request.reviewedBy} ·{' '}
                  {new Date(request.reviewedAt).toLocaleString()}
                </dd>
              </div>
            ) : null}
          </dl>

          {request.notes ? (
            <div>
              <Label>Notes</Label>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                {request.notes}
              </p>
            </div>
          ) : null}

          {request.rejectionReason ? (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              <strong>Decline reason:</strong> {request.rejectionReason}
            </div>
          ) : null}

          {request.allocationContacts?.length ? (
            <div>
              <Label>Contacts & ownership</Label>
              <Table className="mt-2">
                <thead>
                  <tr>
                    <Th>Contact</Th>
                    <Th>Email</Th>
                    <Th>Ownership %</Th>
                  </tr>
                </thead>
                <tbody>
                  {request.allocationContacts.map((contact) => (
                    <tr key={contact.contactId}>
                      <Td className="font-medium">{contact.contactName}</Td>
                      <Td>{contact.email ?? '—'}</Td>
                      <Td>
                        <Badge tone="brand">{contact.ownershipPct}%</Badge>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          ) : null}

          {request.requestType === 'deallocation' ? (
            <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:bg-slate-900/40">
              This request removes an existing ownership allocation after
              approval.
            </div>
          ) : null}

          {request.transferDetails ? (
            <div>
              <Label>Transfer details</Label>
              <dl className="mt-2 grid gap-3 rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-700 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">From</dt>
                  <dd className="font-medium">
                    {request.transferDetails.fromOwnerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">To</dt>
                  <dd className="font-medium">
                    {request.transferDetails.toOwnerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Share to transfer</dt>
                  <dd>
                    <Badge tone="brand">
                      {request.transferDetails.ownershipPct}%
                    </Badge>
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          {request.documents.length ? (
            <div>
              <Label>Supporting documents</Label>
              <div className="mt-2 space-y-2">
                {request.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {doc.documentLabel}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {doc.fileName}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={downloadingId === doc.id}
                      onClick={() => handleDownload(doc.id, doc.fileName)}
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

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

          {request.status === 'pending' ? (
            <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-700">
              <div className="space-y-1.5">
                <Label htmlFor="rejection-reason">
                  Decline reason (optional)
                </Label>
                <Textarea
                  id="rejection-reason"
                  rows={2}
                  value={rejectionReason}
                  disabled={busy}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  placeholder="Explain why this request is being declined…"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  loading={busy}
                  onClick={() => handleReview('approved')}
                >
                  <Check className="h-4 w-4" />
                  Approve
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  loading={busy}
                  className="text-rose-600"
                  onClick={() => handleReview('rejected')}
                >
                  <X className="h-4 w-4" />
                  Decline
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={handleCancel}
                >
                  Cancel request
                </Button>
              </div>
            </div>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}

export function PropertyOwnershipAuditPanel() {
  const [page, setPage] = useState(1);
  const limit = 20;
  const { data, isLoading } = usePropertyOwnershipAuditLogs({ page, limit });

  return (
    <Card>
      <CardHeader
        title="Audit trail"
        description="Tenant-wide log of ownership requests, approvals, allocations, updates, transfers, and removals."
      />
      <CardBody className="space-y-4">
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading audit trail…</p>
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Date</Th>
                  <Th>Action</Th>
                  <Th>Summary</Th>
                  <Th>Property</Th>
                  <Th>Actor</Th>
                </tr>
              </thead>
              <tbody>
                {!data?.data.length ? (
                  <EmptyRow colSpan={6} message="No audit entries yet." />
                ) : (
                  data.data.map((entry, index) => (
                    <tr key={entry.id}>
                      <SerialTd page={page} pageSize={limit} index={index} />
                      <Td>{new Date(entry.createdAt).toLocaleString()}</Td>
                      <Td>
                        <Badge tone="gray">
                          {formatActionLabel(entry.action)}
                        </Badge>
                      </Td>
                      <Td className="max-w-sm">{entry.summary}</Td>
                      <Td>
                        {entry.propertyName ?? '—'}
                        {entry.propertyCode ? (
                          <div className="text-xs text-slate-500">
                            {entry.propertyCode}
                          </div>
                        ) : null}
                      </Td>
                      <Td>{entry.actor?.name ?? entry.actor?.email ?? '—'}</Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
            {data ? (
              <Pagination
                page={page}
                totalPages={data.meta.totalPages}
                total={data.meta.total}
                pageSize={limit}
                onPageChange={setPage}
              />
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}
