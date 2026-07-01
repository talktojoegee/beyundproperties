'use client';

import { useHrEmployeePayslips } from '@saas/hooks';
import type { HrEmployeeProfileDto } from '@saas/types';
import {
  Card,
  CardBody,
  formatDisplayDate,
  Pagination,
  Table,
  Td,
  Th,
} from '@saas/ui';
import Link from 'next/link';
import { useState } from 'react';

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

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function EmployeeProfilePayslipsTab({
  profile,
}: {
  profile: HrEmployeeProfileDto;
}) {
  const [page, setPage] = useState(1);
  const limit = 10;
  const { data, isLoading } = useHrEmployeePayslips(
    profile.id,
    { page, limit },
    profile.entitlements.payroll,
  );

  if (!profile.entitlements.payroll) {
    return (
      <PremiumPlaceholder
        title="Payroll add-on required"
        description="Subscribe to Payroll to access payslips for this employee."
      />
    );
  }

  const rows = data?.data ?? [];
  const meta = data?.meta;

  return (
    <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
      <CardBody className="p-0">
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">
            Payslips
          </h3>
          <p className="text-sm text-slate-500">
            Payment history for this employee
          </p>
        </div>

        {isLoading ? (
          <p className="px-5 py-8 text-sm text-slate-500">Loading payslips…</p>
        ) : rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            No payslips yet.
          </p>
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Period</Th>
                  <Th>Pay date</Th>
                  <Th>Gross</Th>
                  <Th>Net</Th>
                  <Th>Status</Th>
                  <Th>Reference</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <Td className="whitespace-nowrap text-sm">
                      {formatDisplayDate(row.periodStart)} –{' '}
                      {formatDisplayDate(row.periodEnd)}
                    </Td>
                    <Td>{formatDisplayDate(row.payDate)}</Td>
                    <Td>{formatMoney(row.grossAmount, row.currency)}</Td>
                    <Td className="font-medium">
                      {formatMoney(row.netAmount, row.currency)}
                    </Td>
                    <Td className="capitalize">{row.status}</Td>
                    <Td className="text-sm text-slate-500">
                      {row.reference ?? '—'}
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
