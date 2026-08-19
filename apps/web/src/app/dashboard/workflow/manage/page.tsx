'use client';

import { PageHeader } from '@saas/navigation';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { WorkflowManagePanel } from '../../../../components/workflow';

function ManageRequestsContent() {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');
  const initialTab =
    tab === 'mine' || tab === 'authorization' || tab === 'actioned'
      ? tab
      : 'authorization';

  return (
    <>
      <PageHeader
        title="Manage requests"
        description="Review your submissions, authorization inbox, and requests you have already actioned."
      />
      <WorkflowManagePanel initialTab={initialTab} />
    </>
  );
}

export default function WorkflowManagePage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <ManageRequestsContent />
    </Suspense>
  );
}
