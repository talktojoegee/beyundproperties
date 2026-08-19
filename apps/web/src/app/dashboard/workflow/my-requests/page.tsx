'use client';

import { WorkflowRequestsList } from '../../../../components/workflow';

export default function WorkflowMyRequestsPage() {
  return (
    <WorkflowRequestsList
      title="My requests"
      description="Drafts and submissions you have created."
      mine
    />
  );
}
