'use client';

import { getWorkflowTypeRouteSlug } from '@saas/constants';
import { useWorkflowRequests, useWorkflowTypes } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Button, Card, CardBody } from '@saas/ui';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { WorkflowRequestsTable } from './workflow-requests-table';

export function WorkflowTypeRequestsPanel({
  typeCode,
  title,
  description,
}: {
  typeCode: string;
  title: string;
  description: string;
}) {
  const [page, setPage] = useState(1);
  const { data: types } = useWorkflowTypes(false, true);
  const workflowType = useMemo(
    () => types?.find((type) => type.code === typeCode),
    [types, typeCode],
  );

  const { data, isLoading } = useWorkflowRequests(
    {
      page,
      limit: 20,
      workflowTypeId: workflowType?.id,
    },
    Boolean(workflowType?.id),
  );

  const newHref = workflowType
    ? `/dashboard/workflow/requests/new?type=${encodeURIComponent(workflowType.id)}`
    : '/dashboard/workflow/requests/new';

  const routeSlug = getWorkflowTypeRouteSlug(typeCode);

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        action={
          <Link href={newHref}>
            <Button>New {title.toLowerCase()}</Button>
          </Link>
        }
      />

      <Card>
        <CardBody className="space-y-4">
          {!workflowType && !isLoading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              This workflow type is not configured for your organization.
            </p>
          ) : isLoading ? (
            <div className="flex justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
            </div>
          ) : (
            <>
              <WorkflowRequestsTable
                rows={data?.data ?? []}
                emptyMessage={`No ${title.toLowerCase()} yet.`}
              />

              {(data?.meta.totalPages ?? 1) > 1 ? (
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
                    Page {page} of {data?.meta.totalPages ?? 1}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= (data?.meta.totalPages ?? 1)}
                    onClick={() =>
                      setPage((current) =>
                        Math.min(data?.meta.totalPages ?? 1, current + 1),
                      )
                    }
                  >
                    Next
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </CardBody>
      </Card>

      {routeSlug ? (
        <p className="mt-4 text-xs text-slate-500">
          Reference prefix: {workflowType?.referencePrefix ?? '—'}
        </p>
      ) : null}
    </>
  );
}
