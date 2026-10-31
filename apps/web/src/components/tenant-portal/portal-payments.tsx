'use client';

import {
  useTenantPortalHome,
  useTenantPortalPayments,
} from '../../lib/tenant-portal';
import {
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  Table,
  Td,
  Th,
  formatCurrency,
  formatDisplayDateTime,
} from '@saas/ui';
import { Banknote } from 'lucide-react';

const TYPE_LABEL: Record<string, string> = {
  rent: 'Rent',
  deposit: 'Deposit',
  balance: 'Balance',
  fee: 'Fee',
};

const METHOD_LABEL: Record<string, string> = {
  cash: 'Cash',
  bank_transfer: 'Bank transfer',
  card: 'Card',
  cheque: 'Cheque',
  other: 'Other',
};

export function TenantPortalPaymentsPage() {
  const { data: home, isLoading: homeLoading } = useTenantPortalHome();
  const lease = home?.lease;
  const { data: payments, isLoading } = useTenantPortalPayments(lease?.id);
  const workspace = home?.workspace;

  if (homeLoading) {
    return (
      <div className="h-48 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    );
  }

  const balance = Number(lease?.balanceDue ?? 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
          Payments
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Receipts posted by your property manager for this tenancy.
        </p>
      </div>

      <Card>
        <CardBody className="flex items-start gap-3 p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <Banknote className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {balance > 0.009
                ? `Balance due ${formatCurrency(balance)}`
                : 'No outstanding balance'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Online card payment is not enabled in this portal yet. Use the
              account details your property manager gave you, then ask them to
              post the receipt here.
              {workspace?.supportEmail
                ? ` You can reach them at ${workspace.supportEmail}.`
                : ''}
              {workspace?.supportPhone
                ? ` Phone: ${workspace.supportPhone}.`
                : ''}
            </p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Payment history" />
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Type</Th>
                <Th>Method</Th>
                <Th>Reference</Th>
                <Th className="text-right">Amount</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={5} message="Loading payments…" />
              ) : !lease ? (
                <EmptyRow colSpan={5} message="No lease on file." />
              ) : !payments?.length ? (
                <EmptyRow
                  colSpan={5}
                  message="No payments have been posted yet."
                />
              ) : (
                payments.map((payment) => (
                  <tr key={payment.id}>
                    <Td>{formatDisplayDateTime(payment.paidAt)}</Td>
                    <Td>{TYPE_LABEL[payment.type] ?? payment.type}</Td>
                    <Td>{METHOD_LABEL[payment.method] ?? payment.method}</Td>
                    <Td>{payment.reference || '—'}</Td>
                    <Td className="text-right font-medium">
                      {formatCurrency(Number(payment.amount))}
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
