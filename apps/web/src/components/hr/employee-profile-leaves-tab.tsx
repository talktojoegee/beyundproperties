'use client';

import {
  useHrEmployeeLeaveApplications,
  useHrEmployeeLeaveBalances,
  usePermissions,
} from '@saas/hooks';
import type { HrEmployeeProfileDto, HrLeaveApplicationDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyRow,
  formatDisplayDate,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Eye } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { LeaveApplicationDetailModal } from '../leave/leave-application-detail-modal';
import { EmployeeLeaveBalanceCards } from './employee-leave-balance-cards';

function PremiumPlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card className="border-dashed border-slate-200 dark:border-slate-700">
      <CardBody className="flex flex-col items-center justify-center py-14 text-center">
        <p className="font-medium text-slate-900 dark:text-slate-100">
          {title}
        </p>
        <p className="mt-2 max-w-md text-sm text-slate-500">{description}</p>
        <Link
          href="/dashboard/marketplace"
          className="mt-4 text-sm font-medium text-brand-600"
        >
          View in marketplace
        </Link>
      </CardBody>
    </Card>
  );
}

function statusTone(status: string): 'emerald' | 'amber' | 'rose' | 'gray' {
  if (status === 'approved') return 'emerald';
  if (status === 'pending') return 'amber';
  if (status === 'rejected') return 'rose';
  return 'gray';
}

export function EmployeeProfileLeavesTab({
  profile,
}: {
  profile: HrEmployeeProfileDto;
}) {
  const [page, setPage] = useState(1);
  const [selectedApplication, setSelectedApplication] =
    useState<HrLeaveApplicationDto | null>(null);
  const limit = 10;

  const { data, isLoading, refetch } = useHrEmployeeLeaveApplications(
    profile.id,
    { page, limit },
    profile.entitlements.leave,
  );
  const {
    data: balances,
    isLoading: balancesLoading,
    refetch: refetchBalances,
  } = useHrEmployeeLeaveBalances(profile.id, profile.entitlements.leave);
  const { data: authorization } = usePermissions(profile.entitlements.leave);

  const canManageLeave =
    authorization?.permissions.includes('leave:manage') ?? false;

  if (!profile.entitlements.leave) {
    return (
      <PremiumPlaceholder
        title="Leave management add-on required"
        description="Subscribe to Leave Management to view leave applications for this employee."
      />
    );
  }

  const rows = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
        <CardBody className="space-y-4 p-5">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Leave balances
            </h3>
            <p className="text-sm text-slate-500">
              Remaining days by leave type for this employee
            </p>
          </div>
          <EmployeeLeaveBalanceCards
            balances={balances ?? []}
            isLoading={balancesLoading}
          />
        </CardBody>
      </Card>

      <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
        <CardBody className="p-0">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Leave applications
            </h3>
            <p className="text-sm text-slate-500">
              All leave requests submitted for this employee
            </p>
          </div>

          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Leave type</Th>
                <Th>From</Th>
                <Th>To</Th>
                <Th>Days</Th>
                <Th>Status</Th>
                <Th>Submitted</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={8} message="Loading leave applications…" />
              ) : rows.length === 0 ? (
                <EmptyRow colSpan={8} message="No leave applications yet." />
              ) : (
                rows.map((row, index) => (
                  <tr
                    key={row.id}
                    className="hover:bg-brand-50/40 dark:hover:bg-brand-950/20"
                  >
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td className="font-medium">{row.leaveType}</Td>
                    <Td>{formatDisplayDate(row.startDate)}</Td>
                    <Td>{formatDisplayDate(row.endDate)}</Td>
                    <Td className="tabular-nums">{row.days}</Td>
                    <Td>
                      <Badge
                        tone={statusTone(row.status)}
                        className="capitalize"
                      >
                        {row.status.replace(/_/g, ' ')}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-sm text-slate-500">
                      {formatDisplayDate(row.createdAt.slice(0, 10))}
                    </Td>
                    <Td>
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-brand-600 hover:bg-brand-50 hover:text-brand-700"
                          aria-label="View leave request"
                          onClick={() => setSelectedApplication(row)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>

          {meta && meta.total > 0 ? (
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              pageSize={meta.limit}
              onPageChange={setPage}
            />
          ) : null}
        </CardBody>
      </Card>

      <LeaveApplicationDetailModal
        application={selectedApplication}
        open={Boolean(selectedApplication)}
        onClose={() => setSelectedApplication(null)}
        onSuccess={() => {
          void refetch();
          void refetchBalances();
        }}
        showApproveReject={
          canManageLeave && selectedApplication?.status === 'pending'
        }
      />
    </div>
  );
}
