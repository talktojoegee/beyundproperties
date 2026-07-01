'use client';

import { HR_LEAVE_APPLICATION_STATUSES } from '@saas/constants';
import {
  useLeaveApplications,
  useLeaveTypeSummaries,
  usePermissions,
} from '@saas/hooks';
import { SearchableSelect } from '@saas/ui';
import type { HrLeaveApplicationDto } from '@saas/types';
import { useMemo, useState } from 'react';
import { LeaveAddonGate } from '../../../../components/leave/leave-addon-gate';
import { LeaveApplicationDetailModal } from '../../../../components/leave/leave-application-detail-modal';
import {
  LeaveApplyButton,
  LeaveApplyDialog,
} from '../../../../components/leave/leave-apply-dialog';
import { LeaveApplicationsTable } from '../../../../components/leave/leave-applications-table';
import { LeaveTypeSummaryCards } from '../../../../components/leave/leave-type-summary-cards';

export default function LeaveApplicationsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] =
    useState<HrLeaveApplicationDto | null>(null);

  const { data, isLoading, refetch } = useLeaveApplications({
    page,
    limit,
    status: status || undefined,
  });
  const { data: summaries, isLoading: summariesLoading } =
    useLeaveTypeSummaries(true);
  const { data: authorization } = usePermissions();

  const canManage =
    authorization?.permissions.includes('leave:manage') ?? false;

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All statuses' },
      ...HR_LEAVE_APPLICATION_STATUSES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  return (
    <LeaveAddonGate
      title="Leave applications"
      description="All leave requests across your organization"
    >
      <div className="space-y-6">
        <LeaveTypeSummaryCards
          summaries={summaries ?? []}
          isLoading={summariesLoading}
        />

        <div className="max-w-xs">
          <SearchableSelect
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            options={statusOptions}
            name="status"
            label="Status"
            placeholder="Filter by status"
          />
        </div>

        <LeaveApplicationsTable
          applications={data?.data ?? []}
          page={page}
          pageSize={limit}
          total={data?.meta.total ?? 0}
          totalPages={data?.meta.totalPages ?? 1}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setLimit(size);
            setPage(1);
          }}
          isLoading={isLoading}
          onView={setSelectedApplication}
          headerAction={<LeaveApplyButton onClick={() => setApplyOpen(true)} />}
        />
      </div>

      <LeaveApplyDialog
        open={applyOpen}
        onOpenChange={setApplyOpen}
        onSuccess={() => refetch()}
      />

      <LeaveApplicationDetailModal
        application={selectedApplication}
        open={Boolean(selectedApplication)}
        onClose={() => setSelectedApplication(null)}
        onSuccess={() => refetch()}
        showApproveReject={
          canManage && selectedApplication?.status === 'pending'
        }
      />
    </LeaveAddonGate>
  );
}
