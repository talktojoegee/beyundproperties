'use client';

import { HR_LEAVE_APPLICATION_STATUSES } from '@saas/constants';
import type { HrLeaveApplicationDto } from '@saas/types';
import {
  Button,
  EmptyRow,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatDisplayDate,
} from '@saas/ui';
import { Eye } from 'lucide-react';
import type { ReactNode } from 'react';

function statusLabel(status: string) {
  return (
    HR_LEAVE_APPLICATION_STATUSES.find((item) => item.value === status)
      ?.label ?? status
  );
}

function statusClassName(status: string) {
  switch (status) {
    case 'approved':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300';
    case 'rejected':
      return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300';
    case 'pending':
      return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300';
  }
}

export function LeaveApplicationsTable({
  applications,
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  onPageSizeChange,
  isLoading,
  showEmployee = true,
  onView,
  headerAction,
  renderActions,
}: {
  applications: HrLeaveApplicationDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  isLoading?: boolean;
  showEmployee?: boolean;
  onView?: (application: HrLeaveApplicationDto) => void;
  headerAction?: ReactNode;
  renderActions?: (application: HrLeaveApplicationDto) => ReactNode;
}) {
  const colSpan = (showEmployee ? 8 : 7) + 1;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            All leave requests
          </h3>
          <p className="text-sm text-slate-500">
            Track requests, approvals, and reasons across your team
          </p>
        </div>
        {headerAction}
      </div>

      <Table>
        <thead>
          <tr className="bg-slate-50/80 dark:bg-slate-800/50">
            <SerialTh />
            {showEmployee ? <Th>Employee</Th> : null}
            <Th>Leave type</Th>
            <Th>From</Th>
            <Th>To</Th>
            <Th>Days</Th>
            <Th>Reason</Th>
            <Th>Approved by</Th>
            <Th>Status</Th>
            <Th className="text-right">Action</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <EmptyRow colSpan={colSpan} message="Loading applications…" />
          ) : applications.length === 0 ? (
            <EmptyRow colSpan={colSpan} message="No leave applications found" />
          ) : (
            applications.map((application, index) => (
              <tr
                key={application.id}
                className="hover:bg-brand-50/40 dark:hover:bg-brand-950/20"
              >
                <SerialTd index={index} page={page} pageSize={pageSize} />
                {showEmployee ? (
                  <Td className="font-medium text-slate-900 dark:text-slate-100">
                    {application.employeeName}
                  </Td>
                ) : null}
                <Td>{application.leaveType}</Td>
                <Td>{formatDisplayDate(application.startDate)}</Td>
                <Td>{formatDisplayDate(application.endDate)}</Td>
                <Td className="tabular-nums">{application.days}</Td>
                <Td className="max-w-[200px] truncate text-slate-600 dark:text-slate-300">
                  {application.reason || '—'}
                </Td>
                <Td>{application.approvedByName || '—'}</Td>
                <Td>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusClassName(application.status)}`}
                  >
                    {statusLabel(application.status)}
                  </span>
                </Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    {renderActions ? (
                      renderActions(application)
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-brand-600 hover:bg-brand-50 hover:text-brand-700"
                        aria-label="View leave request"
                        onClick={() => onView?.(application)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>

      <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <p className="text-sm text-slate-500">
          {total === 0
            ? 'No entries'
            : `Showing ${(page - 1) * pageSize + 1} to ${Math.min(page * pageSize, total)} of ${total} entries`}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {onPageSizeChange ? (
            <div className="w-40">
              <SearchableSelect
                value={String(pageSize)}
                onChange={(value) => onPageSizeChange(Number(value))}
                options={[
                  { value: '10', label: 'Show 10' },
                  { value: '20', label: 'Show 20' },
                  { value: '50', label: 'Show 50' },
                ]}
                name="pageSize"
                label="Page size"
                placeholder="Page size"
              />
            </div>
          ) : null}
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            onPageChange={onPageChange}
            className="border-0 px-0 py-0"
          />
        </div>
      </div>
    </div>
  );
}
