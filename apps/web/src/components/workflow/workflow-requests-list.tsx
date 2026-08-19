'use client';

import { useWorkflowRequests, useWorkflowTypes } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Button, Card, CardBody, SearchableSelect } from '@saas/ui';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { WorkflowRequestsTable } from './workflow-requests-table';

export function WorkflowRequestsList({
  title,
  description,
  mine = false,
  defaultWorkflowTypeId = '',
}: {
  title: string;
  description: string;
  mine?: boolean;
  defaultWorkflowTypeId?: string;
}) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [workflowTypeId, setWorkflowTypeId] = useState(defaultWorkflowTypeId);

  const { data: types } = useWorkflowTypes(false, true);
  const { data, isLoading } = useWorkflowRequests(
    {
      page,
      limit: 20,
      mine,
      status: status || undefined,
      workflowTypeId: workflowTypeId || undefined,
    },
    true,
  );

  const typeOptions = useMemo(
    () => [
      { value: '', label: 'All types' },
      ...(types ?? [])
        .filter((type) => type.code !== 'LEAVE_REQUEST')
        .map((type) => ({
          value: type.id,
          label: type.name,
        })),
    ],
    [types],
  );

  const statusOptions = [
    { value: '', label: 'All statuses' },
    { value: 'draft', label: 'Draft' },
    { value: 'pending_approval', label: 'Pending approval' },
    { value: 'returned', label: 'Returned' },
    { value: 'finally_approved', label: 'Finally approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  const totalPages = data?.meta.totalPages ?? 1;

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        action={
          <Link href="/dashboard/workflow/requests/new">
            <Button>New request</Button>
          </Link>
        }
      />

      <Card>
        <CardBody className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <SearchableSelect
              value={workflowTypeId}
              onChange={setWorkflowTypeId}
              options={typeOptions}
              placeholder="Filter by type"
            />
            <SearchableSelect
              value={status}
              onChange={setStatus}
              options={statusOptions}
              placeholder="Filter by status"
            />
          </div>

          {isLoading ? (
            <div className="flex justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
            </div>
          ) : (
            <WorkflowRequestsTable rows={data?.data ?? []} />
          )}

          {totalPages > 1 ? (
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-slate-500">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
              >
                Next
              </Button>
            </div>
          ) : null}
        </CardBody>
      </Card>
    </>
  );
}
