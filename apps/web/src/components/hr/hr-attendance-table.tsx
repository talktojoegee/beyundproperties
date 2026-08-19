'use client';

import { HR_ATTENDANCE_ENTRY_STATUSES } from '@saas/constants';
import type { HrAttendanceEntryDto } from '@saas/types';
import {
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
import type { ReactNode } from 'react';

function statusLabel(status: string) {
  return (
    HR_ATTENDANCE_ENTRY_STATUSES.find((item) => item.value === status)?.label ??
    status
  );
}

function statusClassName(status: string) {
  switch (status) {
    case 'open':
      return 'border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500/30 dark:bg-brand-950/40 dark:text-brand-300';
    case 'closed':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300';
  }
}

function formatClockTime(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatWorkedDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function HrAttendanceTable({
  entries,
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  onPageSizeChange,
  isLoading,
  headerAction,
}: {
  entries: HrAttendanceEntryDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  isLoading?: boolean;
  headerAction?: ReactNode;
}) {
  const colSpan = 9;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Attendance records
          </h3>
          <p className="text-sm text-slate-500">
            Clock-in sessions with worked time and network details
          </p>
        </div>
        {headerAction}
      </div>

      <Table>
        <thead>
          <tr>
            <SerialTh />
            <Th>Employee</Th>
            <Th>Department</Th>
            <Th>Work date</Th>
            <Th>Clock in</Th>
            <Th>Clock out</Th>
            <Th>Worked</Th>
            <Th>Status</Th>
            <Th>IP</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <EmptyRow colSpan={colSpan} message="Loading attendance…" />
          ) : entries.length === 0 ? (
            <EmptyRow colSpan={colSpan} message="No attendance records found" />
          ) : (
            entries.map((entry, index) => (
              <tr key={entry.id}>
                <SerialTd index={index} page={page} pageSize={pageSize} />
                <Td className="font-medium text-slate-900 dark:text-slate-100">
                  {entry.employeeName}
                </Td>
                <Td>{entry.departmentName ?? '—'}</Td>
                <Td>{formatDisplayDate(entry.workDate)}</Td>
                <Td>{formatClockTime(entry.clockInAt)}</Td>
                <Td>{formatClockTime(entry.clockOutAt)}</Td>
                <Td>{formatWorkedDuration(entry.workedSeconds)}</Td>
                <Td>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${statusClassName(entry.status)}`}
                  >
                    {statusLabel(entry.status)}
                  </span>
                </Td>
                <Td className="font-mono text-xs text-slate-500">
                  {entry.clockInIp ?? '—'}
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>

      <div className="border-t border-slate-200 px-5 py-4 dark:border-slate-800">
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          totalPages={totalPages}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </div>
    </div>
  );
}

export function HrAttendanceStatusFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <SearchableSelect
      value={value}
      onChange={onChange}
      options={[
        { value: '', label: 'All statuses' },
        ...HR_ATTENDANCE_ENTRY_STATUSES.map((item) => ({
          value: item.value,
          label: item.label,
        })),
      ]}
      name="status"
      label="Status"
      placeholder="Filter by status"
    />
  );
}
