'use client';

import { useWorkflowRequests, useWorkflowTypes } from '@saas/hooks';
import { Button, Card, CardBody, SearchableSelect, cn } from '@saas/ui';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { WorkflowRequestsTable } from './workflow-requests-table';

type ManageTab = 'mine' | 'authorization' | 'actioned';

const TABS: Array<{
  id: ManageTab;
  label: string;
  description: string;
}> = [
  {
    id: 'mine',
    label: 'My requests',
    description: 'Drafts and submissions you created.',
  },
  {
    id: 'authorization',
    label: 'Authorization',
    description: 'Requests waiting for your approval, delegation, or routing.',
  },
  {
    id: 'actioned',
    label: 'Actioned by me',
    description: 'Requests you have already approved, rejected, returned, or delegated.',
  },
];

export function WorkflowManagePanel({
  initialTab = 'authorization',
}: {
  initialTab?: ManageTab;
}) {
  const [tab, setTab] = useState<ManageTab>(initialTab);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [workflowTypeId, setWorkflowTypeId] = useState('');

  const activeTab = TABS.find((item) => item.id === tab) ?? TABS[1];
  const { data: types } = useWorkflowTypes(false, true);
  const { data, isLoading } = useWorkflowRequests(
    {
      page,
      limit: 20,
      mine: tab === 'mine',
      pendingApprovals: tab === 'authorization',
      actionedByMe: tab === 'actioned',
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
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setPage(1);
            }}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-medium transition',
              tab === item.id
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="text-sm text-slate-500">{activeTab.description}</p>

      <Card>
        <CardBody className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <SearchableSelect
              value={workflowTypeId}
              onChange={(value) => {
                setWorkflowTypeId(value);
                setPage(1);
              }}
              options={typeOptions}
              placeholder="Filter by type"
            />
            <SearchableSelect
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              options={statusOptions}
              placeholder="Filter by status"
            />
          </div>

          {isLoading ? (
            <div className="flex justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
            </div>
          ) : (
            <WorkflowRequestsTable
              rows={data?.data ?? []}
              emptyMessage={
                tab === 'authorization'
                  ? 'Your authorization inbox is clear.'
                  : tab === 'actioned'
                    ? 'You have not actioned any requests yet.'
                    : 'You have not created any requests yet.'
              }
            />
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

      <div className="flex justify-end">
        <Link href="/dashboard/workflow/requests/new">
          <Button>New request</Button>
        </Link>
      </div>
    </div>
  );
}
