'use client';

import { useAccountingBalanceSheet } from '@saas/hooks';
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

function SectionTable({
  title,
  rows,
  total,
  isLoading,
}: {
  title: string;
  rows: Array<{
    accountId: string;
    code: string;
    name: string;
    balance: string;
  }>;
  total: string;
  isLoading: boolean;
}) {
  return (
    <Card>
      <CardBody className="p-0">
        <div className="border-b px-4 py-3 font-semibold">{title}</div>
        <Table>
          <thead>
            <tr>
              <SerialTh />
              <Th>Account</Th>
              <Th>Balance</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={3} message="Loading…" />
            ) : rows.length === 0 ? (
              <EmptyRow colSpan={3} message={`No ${title.toLowerCase()}.`} />
            ) : (
              rows.map((row, index) => (
                <tr key={row.accountId}>
                  <SerialTd index={index} />
                  <Td>
                    <span className="font-mono text-sm">{row.code}</span>{' '}
                    {row.name}
                  </Td>
                  <Td>
                    <CurrencyDisplay amount={row.balance} />
                  </Td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 font-semibold dark:bg-slate-900/50">
              <Td colSpan={2}>Total {title.toLowerCase()}</Td>
              <Td>
                <CurrencyDisplay amount={total} />
              </Td>
            </tr>
          </tfoot>
        </Table>
      </CardBody>
    </Card>
  );
}

export default function BalanceSheetReportPage() {
  const [asOf, setAsOf] = useState(new Date().toISOString().slice(0, 10));
  const { data, isLoading } = useAccountingBalanceSheet(asOf, true);

  return (
    <AccountingAddonGate
      title="Balance sheet"
      description="Assets, liabilities, and equity as of a date"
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
        <CardBody className="max-w-xs">
          <label className="mb-1.5 block text-sm font-medium">As of</label>
          <DatePicker value={asOf} onChange={setAsOf} />
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionTable
          title="Assets"
          rows={data?.assets ?? []}
          total={data?.totalAssets ?? '0.00'}
          isLoading={isLoading}
        />
        <div className="space-y-6">
          <SectionTable
            title="Liabilities"
            rows={data?.liabilities ?? []}
            total={data?.totalLiabilities ?? '0.00'}
            isLoading={isLoading}
          />
          <SectionTable
            title="Equity"
            rows={data?.equity ?? []}
            total={data?.totalEquity ?? '0.00'}
            isLoading={isLoading}
          />
        </div>
      </div>

      {data ? (
        <Card className="mt-6">
          <CardBody className="flex flex-wrap items-center justify-between gap-4 text-sm">
            <span>
              Total assets: <CurrencyDisplay amount={data.totalAssets} />
            </span>
            <span>
              Liabilities + equity:{' '}
              <CurrencyDisplay amount={data.totalLiabilitiesAndEquity} />
            </span>
          </CardBody>
        </Card>
      ) : null}
    </AccountingAddonGate>
  );
}
