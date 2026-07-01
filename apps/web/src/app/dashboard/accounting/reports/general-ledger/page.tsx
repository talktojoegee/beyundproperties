'use client';

import { useAccountingAccounts, useAccountingGeneralLedger } from '@saas/hooks';
import {
  Card,
  CardBody,
  CurrencyDisplay,
  DatePicker,
  EmptyRow,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatDisplayDate,
} from '@saas/ui';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AccountingAddonGate } from '../../../../../components/accounting/accounting-addon-gate';

export default function GeneralLedgerReportPage() {
  const [accountId, setAccountId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const { data: accounts = [] } = useAccountingAccounts(false, true);
  const { data, isLoading } = useAccountingGeneralLedger(
    {
      accountId: accountId || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    },
    true,
  );

  const accountOptions = useMemo(
    () => [
      { value: '', label: 'All accounts' },
      ...accounts.map((account) => ({
        value: account.id,
        label: `${account.code} — ${account.name}`,
      })),
    ],
    [accounts],
  );

  return (
    <AccountingAddonGate
      title="General ledger"
      description="Posted journal lines with running balances"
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
        <CardBody className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Account</label>
            <SearchableSelect
              value={accountId}
              onChange={setAccountId}
              options={accountOptions}
            />
          </div>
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

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Date</Th>
                <Th>Entry</Th>
                <Th>Account</Th>
                <Th>Description</Th>
                <Th>Debit</Th>
                <Th>Credit</Th>
                <Th>Balance</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={8} message="Loading report…" />
              ) : !data?.rows.length ? (
                <EmptyRow colSpan={8} message="No posted lines found." />
              ) : (
                data.rows.map((row, index) => (
                  <tr key={row.id}>
                    <SerialTd index={index} />
                    <Td>{formatDisplayDate(row.entryDate)}</Td>
                    <Td className="font-mono text-sm">{row.entryNumber}</Td>
                    <Td>
                      <div className="font-mono text-sm">{row.accountCode}</div>
                      <div className="text-xs text-slate-500">
                        {row.accountName}
                      </div>
                    </Td>
                    <Td>{row.description ?? '—'}</Td>
                    <Td>
                      <CurrencyDisplay amount={row.debit} />
                    </Td>
                    <Td>
                      <CurrencyDisplay amount={row.credit} />
                    </Td>
                    <Td>
                      <CurrencyDisplay amount={row.runningBalance} />
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </AccountingAddonGate>
  );
}
