'use client';

import { PageHeader } from '@saas/navigation';
import { WorkflowRequestForm } from '../../../../../components/workflow';

export default function NewWorkflowRequestPage() {
  return (
    <>
      <PageHeader
        title="New request"
        description="Create a draft or submit directly for approval."
      />
      <WorkflowRequestForm />
    </>
  );
}
