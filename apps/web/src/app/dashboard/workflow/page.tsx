'use client';

import {
  useWorkflowOverview,
  useWorkflowPendingApprovals,
  useWorkflowRequests,
} from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Button, Card, CardBody, ColorStatCard } from '@saas/ui';
import { CheckCircle2, Clock3, FileText, GitBranch } from 'lucide-react';
import Link from 'next/link';
import { WorkflowRequestsTable } from '../../../components/workflow';

export default function WorkflowOverviewPage() {
  const { data: overview, isLoading } = useWorkflowOverview(true);
  const { data: recentRequests } = useWorkflowRequests({ page: 1, limit: 5 }, true);
  const { data: pendingApprovals } = useWorkflowPendingApprovals(
    { page: 1, limit: 5 },
    true,
  );

  return (
    <>
      <PageHeader
        title="Workflow overview"
        description="Track approvals, drafts, and organization-wide request activity."
        action={
          <Link href="/dashboard/workflow/requests/new">
            <Button>New request</Button>
          </Link>
        }
      />

      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ColorStatCard
            label="Pending approvals"
            value={isLoading ? '—' : String(overview?.pendingApprovalsCount ?? 0)}
            icon={<Clock3 className="h-5 w-5" />}
            color="amber"
          />
          <ColorStatCard
            label="My requests"
            value={isLoading ? '—' : String(overview?.myRequestsCount ?? 0)}
            icon={<FileText className="h-5 w-5" />}
            color="blue"
          />
          <ColorStatCard
            label="Drafts"
            value={isLoading ? '—' : String(overview?.draftCount ?? 0)}
            icon={<GitBranch className="h-5 w-5" />}
            color="violet"
          />
          <ColorStatCard
            label="Finally approved"
            value={isLoading ? '—' : String(overview?.finallyApprovedCount ?? 0)}
            icon={<CheckCircle2 className="h-5 w-5" />}
            color="emerald"
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card>
            <CardBody>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold">Recent requests</h3>
                <Link
                  href="/dashboard/workflow/requests"
                  className="text-sm font-medium text-brand-600"
                >
                  View all
                </Link>
              </div>
              <WorkflowRequestsTable rows={recentRequests?.data ?? []} />
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold">Authorization inbox</h3>
                <Link
                  href="/dashboard/workflow/manage?tab=authorization"
                  className="text-sm font-medium text-brand-600"
                >
                  Manage requests
                </Link>
              </div>
              <WorkflowRequestsTable
                rows={pendingApprovals?.data ?? []}
                emptyMessage="No items waiting for your approval."
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
