'use client';

import type { WorkflowRequestSummaryDto } from '@saas/types';
import {
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatDisplayDate,
} from '@saas/ui';
import Link from 'next/link';
import {
  formatWorkflowAmount,
  WorkflowStatusBadge,
} from './workflow-shared';

export function WorkflowRequestsTable({
  rows,
  emptyMessage = 'No requests found.',
}: {
  rows: WorkflowRequestSummaryDto[];
  emptyMessage?: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">{emptyMessage}</p>
    );
  }

  return (
    <Table>
      <thead>
        <tr>
          <SerialTh />
          <Th>Reference</Th>
          <Th>Title</Th>
          <Th>Type</Th>
          <Th>Status</Th>
          <Th>Amount</Th>
          <Th>Assignee</Th>
          <Th>Submitted</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={row.id}>
            <SerialTd index={index} />
            <Td>
              <Link
                href={`/dashboard/workflow/requests/${row.id}`}
                className="font-medium text-brand-600 hover:text-brand-700"
              >
                {row.referenceNumber}
              </Link>
            </Td>
            <Td>{row.title}</Td>
            <Td>{row.workflowTypeName}</Td>
            <Td>
              <WorkflowStatusBadge status={row.status} />
            </Td>
            <Td>{formatWorkflowAmount(row.amount, row.currency)}</Td>
            <Td>{row.currentAssigneeName ?? '—'}</Td>
            <Td>
              {row.submittedAt
                ? formatDisplayDate(row.submittedAt)
                : formatDisplayDate(row.createdAt)}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
