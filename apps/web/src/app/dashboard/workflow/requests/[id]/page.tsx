'use client';

import { PageHeader } from '@saas/navigation';
import { use } from 'react';
import { WorkflowRequestDetailView } from '../../../../../components/workflow';

export default function WorkflowRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <>
      <PageHeader
        title="Request detail"
        description="Review the approval chain, audit trail, and available actions."
      />
      <WorkflowRequestDetailView id={id} />
    </>
  );
}
