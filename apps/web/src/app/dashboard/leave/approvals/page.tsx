'use client';

import { useLeaveApprovals } from '@saas/hooks';
import { Card, CardBody } from '@saas/ui';
import type { HrLeaveApplicationDto } from '@saas/types';
import { useState } from 'react';
import { LeaveAddonGate } from '../../../../components/leave/leave-addon-gate';
import { LeaveApplicationDetailModal } from '../../../../components/leave/leave-application-detail-modal';
import { LeaveApplicationsTable } from '../../../../components/leave/leave-applications-table';

export default function LeaveApprovalsPage() {
  const [page, setPage] = useState(1);
  const limit = 20;
  const [selectedApplication, setSelectedApplication] =
    useState<HrLeaveApplicationDto | null>(null);

  const { data, isLoading, refetch } = useLeaveApprovals({ page, limit });

  return (
    <LeaveAddonGate
      title="Leave approvals"
      description="Review and action pending leave requests"
    >
      <Card>
        <CardBody>
          <LeaveApplicationsTable
            applications={data?.data ?? []}
            page={page}
            pageSize={limit}
            total={data?.meta.total ?? 0}
            totalPages={data?.meta.totalPages ?? 1}
            onPageChange={setPage}
            isLoading={isLoading}
            onView={setSelectedApplication}
          />
        </CardBody>
      </Card>

      <LeaveApplicationDetailModal
        application={selectedApplication}
        open={Boolean(selectedApplication)}
        onClose={() => setSelectedApplication(null)}
        onSuccess={() => refetch()}
        showApproveReject={selectedApplication?.status === 'pending'}
      />
    </LeaveAddonGate>
  );
}
