'use client';

import { useWorkflowRequest } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { use } from 'react';
import { WorkflowRequestForm } from '../../../../../../components/workflow';

export default function EditWorkflowRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: request, isLoading } = useWorkflowRequest(id, true);

  return (
    <>
      <PageHeader
        title="Edit request"
        description="Update draft or returned requests before resubmitting."
      />
      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      ) : request ? (
        <WorkflowRequestForm existing={request} />
      ) : null}
    </>
  );
}
