'use client';

import { useHrEmployeeAuditLogs } from '@saas/hooks';
import {
  Card,
  CardBody,
  formatDisplayDateTime,
  Pagination,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { History } from 'lucide-react';
import { useState } from 'react';

function formatAuditValue(value: string | null) {
  if (!value) {
    return '—';
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-');
    return `${day}/${month}/${year}`;
  }
  return value.replace(/_/g, ' ');
}

export function EmployeeAuditTrailCard({ employeeId }: { employeeId: string }) {
  const [page, setPage] = useState(1);
  const limit = 10;
  const { data, isLoading } = useHrEmployeeAuditLogs(employeeId, {
    page,
    limit,
  });

  const logs = data?.data ?? [];
  const meta = data?.meta;

  return (
    <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
      <CardBody className="p-0">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
            <History className="h-4 w-4 text-slate-600 dark:text-slate-300" />
          </span>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Audit trail
            </h3>
            <p className="text-sm text-slate-500">
              Changes made to this employee record
            </p>
          </div>
        </div>

        {isLoading ? (
          <p className="px-5 py-8 text-sm text-slate-500">
            Loading audit trail…
          </p>
        ) : logs.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            No audit entries yet. Updates to this profile will appear here.
          </p>
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>User</Th>
                  <Th>Action</Th>
                  <Th>Details</Th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <Td className="whitespace-nowrap text-sm">
                      {formatDisplayDateTime(log.createdAt)}
                    </Td>
                    <Td className="text-sm">{log.actorName}</Td>
                    <Td className="capitalize text-sm">{log.action}</Td>
                    <Td className="text-sm text-slate-600 dark:text-slate-300">
                      {log.changes.length > 0 ? (
                        <ul className="space-y-1">
                          {log.changes.map((change) => (
                            <li key={`${log.id}-${change.field}`}>
                              <span className="font-medium text-slate-700 dark:text-slate-200">
                                {change.label}:
                              </span>{' '}
                              {formatAuditValue(change.oldValue)} →{' '}
                              {formatAuditValue(change.newValue)}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        (log.summary ?? '—')
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {meta ? (
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                total={meta.total}
                pageSize={meta.limit}
                onPageChange={setPage}
              />
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}
