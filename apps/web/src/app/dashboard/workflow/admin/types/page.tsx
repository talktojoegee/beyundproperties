'use client';

import { PageHeader } from '@saas/navigation';
import { WorkflowTypesPanel } from '../../../../../components/workflow';

export default function WorkflowTypesAdminPage() {
  return (
    <>
      <PageHeader
        title="Workflow types"
        description="Manage the request types available to your organization."
      />
      <WorkflowTypesPanel />
    </>
  );
}
