'use client';

import { useLeaveApplications } from '@saas/hooks';
import { Card, CardBody } from '@saas/ui';
import type { HrLeaveApplicationDto } from '@saas/types';
import { useState } from 'react';
import { LeaveAddonGate } from '../../../../components/leave/leave-addon-gate';
import { LeaveApplicationDetailModal } from '../../../../components/leave/leave-application-detail-modal';
import { LeaveApplicationsTable } from '../../../../components/leave/leave-applications-table';
import { LeaveRequestForm } from '../../../../components/leave/leave-request-form';

export default function LeaveMyRequestsPage() {
  const [page, setPage] = useState(1);
  const limit = 20;
  const [selectedApplication, setSelectedApplication] =
    useState<HrLeaveApplicationDto | null>(null);

  const { data, isLoading, refetch } = useLeaveApplications({
    page,
    limit,
    mine: true,
  });

  return (
    <LeaveAddonGate
      title="My leave requests"
      description="Submit and track your own leave applications"
    >
      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card>
          <CardBody>
            <h3 className="mb-4 font-semibold text-slate-900 dark:text-slate-100">
              New request
            </h3>
            <LeaveRequestForm onSuccess={() => refetch()} />
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <h3 className="mb-4 font-semibold text-slate-900 dark:text-slate-100">
              Your applications
            </h3>
            <LeaveApplicationsTable
              applications={data?.data ?? []}
              page={page}
              pageSize={limit}
              total={data?.meta.total ?? 0}
              totalPages={data?.meta.totalPages ?? 1}
              onPageChange={setPage}
              isLoading={isLoading}
              showEmployee={false}
              onView={setSelectedApplication}
            />
          </CardBody>
        </Card>
      </div>

      <LeaveApplicationDetailModal
        application={selectedApplication}
        open={Boolean(selectedApplication)}
        onClose={() => setSelectedApplication(null)}
        onSuccess={() => refetch()}
      />
    </LeaveAddonGate>
  );
}
