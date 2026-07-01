'use client';

import { useAccountingTrialBalance } from '@saas/hooks';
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

export default function TrialBalanceReportPage() {
  const [asOf, setAsOf] = useState(new Date().toISOString().slice(0, 10));
  const { data, isLoading } = useAccountingTrialBalance(asOf, true);

  return (
    <AccountingAddonGate
      title="Trial balance"
      description="Account balances as of a specific date"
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

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Code</Th>
                <Th>Account</Th>
                <Th>Type</Th>
                <Th>Debit</Th>
                <Th>Credit</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={6} message="Loading report…" />
              ) : !data?.rows.length ? (
                <EmptyRow colSpan={6} message="No posted activity yet." />
              ) : (
                data.rows.map((row, index) => (
                  <tr key={row.accountId}>
                    <SerialTd index={index} />
                    <Td className="font-mono text-sm">{row.code}</Td>
                    <Td>{row.name}</Td>
                    <Td className="capitalize">{row.type}</Td>
                    <Td>
                      <CurrencyDisplay amount={row.debit} />
                    </Td>
                    <Td>
                      <CurrencyDisplay amount={row.credit} />
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
            {data ? (
              <tfoot>
                <tr className="bg-slate-50 font-semibold dark:bg-slate-900/50">
                  <Td colSpan={4}>Totals</Td>
                  <Td>
                    <CurrencyDisplay amount={data.totals.debit} />
                  </Td>
                  <Td>
                    <CurrencyDisplay amount={data.totals.credit} />
                  </Td>
                </tr>
              </tfoot>
            ) : null}
          </Table>
        </CardBody>
      </Card>
    </AccountingAddonGate>
  );
}
