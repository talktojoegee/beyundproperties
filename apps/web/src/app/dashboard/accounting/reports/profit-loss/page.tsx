'use client';

import { useAccountingProfitLoss } from '@saas/hooks';
import {
  Card,
  CardBody,
  CurrencyDisplay,
  DatePicker,
  EmptyRow,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import Link from 'next/link';
import { useState } from 'react';
import { AccountingAddonGate } from '../../../../../components/accounting/accounting-addon-gate';

export default function ProfitLossReportPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const { data, isLoading } = useAccountingProfitLoss(
    {
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    },
    true,
  );

  return (
    <AccountingAddonGate
      title="Profit & loss"
      description="Revenue and expenses for a date range"
      action={
        <Link
          href="/dashboard/accounting/reports"
          className="text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          All reports
        </Link>
      }
    >
      <Card className="mb-6">
        <CardBody className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">From</label>
            <DatePicker value={dateFrom} onChange={setDateFrom} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">To</label>
            <DatePicker value={dateTo} onChange={setDateTo} />
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardBody className="p-0">
            <div className="border-b px-4 py-3 font-semibold">Revenue</div>
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Account</Th>
                  <Th>Amount</Th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={3} message="Loading…" />
                ) : !data?.revenue.length ? (
                  <EmptyRow colSpan={3} message="No revenue." />
                ) : (
                  data.revenue.map((row, index) => (
                    <tr key={row.accountId}>
                      <SerialTd index={index} />
                      <Td>
                        <span className="font-mono text-sm">{row.code}</span>{' '}
                        {row.name}
                      </Td>
                      <Td>
                        <CurrencyDisplay amount={row.amount} />
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
              {data ? (
                <tfoot>
                  <tr className="bg-slate-50 font-semibold dark:bg-slate-900/50">
                    <Td colSpan={2}>Total revenue</Td>
                    <Td>
                      <CurrencyDisplay amount={data.totalRevenue} />
                    </Td>
                  </tr>
                </tfoot>
              ) : null}
            </Table>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-0">
            <div className="border-b px-4 py-3 font-semibold">Expenses</div>
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Account</Th>
                  <Th>Amount</Th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={3} message="Loading…" />
                ) : !data?.expenses.length ? (
                  <EmptyRow colSpan={3} message="No expenses." />
                ) : (
                  data.expenses.map((row, index) => (
                    <tr key={row.accountId}>
                      <SerialTd index={index} />
                      <Td>
                        <span className="font-mono text-sm">{row.code}</span>{' '}
                        {row.name}
                      </Td>
                      <Td>
                        <CurrencyDisplay amount={row.amount} />
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
              {data ? (
                <tfoot>
                  <tr className="bg-slate-50 font-semibold dark:bg-slate-900/50">
                    <Td colSpan={2}>Total expenses</Td>
                    <Td>
                      <CurrencyDisplay amount={data.totalExpenses} />
                    </Td>
                  </tr>
                </tfoot>
              ) : null}
            </Table>
          </CardBody>
        </Card>
      </div>

      {data ? (
        <Card className="mt-6">
          <CardBody className="flex items-center justify-between">
            <span className="text-lg font-semibold">Net income</span>
            <span className="text-2xl font-bold tabular-nums">
              <CurrencyDisplay amount={data.netIncome} />
            </span>
          </CardBody>
        </Card>
      ) : null}
    </AccountingAddonGate>
  );
}
