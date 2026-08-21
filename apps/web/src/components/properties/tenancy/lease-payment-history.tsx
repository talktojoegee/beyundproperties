'use client';

import { downloadLeaseReceipt, useLeasePayments } from '@saas/hooks';
import { LeaseDto, LeaseFeeLineItemDto, LeasePaymentDto } from '@saas/types';
import {
  Button,
  EmptyRow,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  notifyTransactionError,
} from '@saas/ui';
import { ArrowLeft, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  LeaseStatusBadge,
  formatLeaseAmount,
  formatLeaseDate,
  needsLeasePayment,
} from './tenancy-shared';

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  rent: 'Annual rent',
  deposit: 'Initial payment',
  balance: 'Balance payment',
  fee: 'Fee',
};

type InvoiceLine = {
  key: string;
  description: string;
  amount: number;
  kind: 'fee' | 'rent';
};

function buildInvoiceLines(lease: LeaseDto): InvoiceLine[] {
  const feeLines = (lease.feeLineItems ?? []).map(
    (item: LeaseFeeLineItemDto) => ({
      key: item.id,
      description: item.label,
      amount: Number(item.amount) || 0,
      kind: 'fee' as const,
    }),
  );

  return [
    ...feeLines,
    {
      key: `rent-${lease.id}`,
      description: 'Annual rent',
      amount: Number(lease.rentAmount) || 0,
      kind: 'rent' as const,
    },
  ];
}

function paymentDescription(payment: LeasePaymentDto) {
  if (payment.type === 'fee' && payment.notes) {
    return payment.notes.split('—')[0]?.trim() || PAYMENT_TYPE_LABELS.fee;
  }
  return PAYMENT_TYPE_LABELS[payment.type] ?? payment.type;
}

export function LeaseInvoicePanel({
  lease,
  onBack,
  onRecordPayment,
}: {
  lease: LeaseDto;
  onBack?: () => void;
  onRecordPayment?: (lease: LeaseDto) => void;
}) {
  const { data: payments, isLoading } = useLeasePayments(
    lease.id,
    lease.status !== 'draft',
  );
  const [downloading, setDownloading] = useState(false);

  const invoiceLines = useMemo(() => buildInvoiceLines(lease), [lease]);
  const invoiceTotal = useMemo(
    () => invoiceLines.reduce((sum, line) => sum + line.amount, 0),
    [invoiceLines],
  );
  const paymentRows = payments ?? [];
  const canDownloadReceipt = lease.status !== 'draft' && paymentRows.length > 0;

  async function handleDownloadReceipt() {
    setDownloading(true);
    try {
      await downloadLeaseReceipt(lease.id);
    } catch (error) {
      notifyTransactionError(
        'Receipt download failed',
        error instanceof Error ? error.message : undefined,
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="mb-2 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to leases
            </button>
          ) : null}
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Lease invoice · Unit {lease.unitNumber}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {formatLeaseDate(lease.startDate)} –{' '}
            {formatLeaseDate(lease.endDate)}
          </p>
          <div className="mt-2">
            <LeaseStatusBadge status={lease.status} />
          </div>
        </div>
        <div className="text-right text-sm">
          <p className="text-slate-500">
            Invoice total{' '}
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {formatLeaseAmount(invoiceTotal.toFixed(2))}
            </span>
          </p>
          <p className="mt-1 text-slate-500">
            Paid{' '}
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {formatLeaseAmount(lease.amountPaid)}
            </span>
            {' · '}
            Balance{' '}
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {formatLeaseAmount(lease.balanceDue)}
            </span>
          </p>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            {canDownloadReceipt ? (
              <Button
                size="sm"
                variant="outline"
                disabled={downloading}
                onClick={handleDownloadReceipt}
              >
                <Download className="h-3.5 w-3.5" />
                {downloading ? 'Downloading…' : 'Download receipt'}
              </Button>
            ) : null}
            {onRecordPayment && needsLeasePayment(lease) ? (
              <Button size="sm" onClick={() => onRecordPayment(lease)}>
                Record payment
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <div>
        <div className="border-y border-slate-200/80 px-5 py-3 dark:border-slate-700/80">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Amount breakdown
          </h4>
          <p className="mt-0.5 text-xs text-slate-500">
            Fees and annual rent that make up this lease agreement.
          </p>
        </div>
        <Table>
          <thead>
            <tr>
              <SerialTh />
              <Th>Description</Th>
              <Th className="text-right">Amount</Th>
            </tr>
          </thead>
          <tbody>
            {invoiceLines.map((line, index) => (
              <tr key={line.key}>
                <SerialTd
                  index={index}
                  page={1}
                  pageSize={invoiceLines.length}
                />
                <Td>
                  <span className="font-medium">{line.description}</span>
                  <span className="mt-0.5 block text-xs capitalize text-slate-500">
                    {line.kind === 'rent' ? 'Rent' : 'Fee / charge'}
                  </span>
                </Td>
                <Td className="text-right">
                  {formatLeaseAmount(line.amount.toFixed(2))}
                </Td>
              </tr>
            ))}
            <tr className="bg-slate-50/80 dark:bg-slate-900/40">
              <Td
                colSpan={2}
                className="font-semibold text-slate-900 dark:text-slate-100"
              >
                Total
              </Td>
              <Td className="text-right font-semibold text-slate-900 dark:text-slate-100">
                {formatLeaseAmount(invoiceTotal.toFixed(2))}
              </Td>
            </tr>
          </tbody>
        </Table>
      </div>

      <div>
        <div className="border-y border-slate-200/80 px-5 py-3 dark:border-slate-700/80">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Payments received
          </h4>
          <p className="mt-0.5 text-xs text-slate-500">
            Allocation of payments against this lease. Download one receipt for
            the full breakdown.
          </p>
        </div>
        <Table>
          <thead>
            <tr>
              <SerialTh />
              <Th>Date</Th>
              <Th>Description</Th>
              <Th>Amount</Th>
              <Th>Method</Th>
            </tr>
          </thead>
          <tbody>
            {lease.status === 'draft' ? (
              <EmptyRow
                colSpan={5}
                message="Activate this lease to record payments and download a receipt."
              />
            ) : isLoading ? (
              <EmptyRow colSpan={5} message="Loading payments…" />
            ) : !paymentRows.length ? (
              <EmptyRow colSpan={5} message="No payments recorded yet." />
            ) : (
              paymentRows.map((payment: LeasePaymentDto, index) => (
                <tr key={payment.id}>
                  <SerialTd
                    index={index}
                    page={1}
                    pageSize={paymentRows.length}
                  />
                  <Td>{formatLeaseDate(payment.paidAt.slice(0, 10))}</Td>
                  <Td>{paymentDescription(payment)}</Td>
                  <Td>{formatLeaseAmount(payment.amount)}</Td>
                  <Td className="capitalize">
                    {payment.method.replaceAll('_', ' ')}
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </div>
    </div>
  );
}

/** @deprecated Prefer LeaseInvoicePanel for a single selected lease. */
export function LeasePaymentHistory({ leases }: { leases: LeaseDto[] }) {
  const eligible = leases.filter((lease) => lease.status !== 'draft');

  if (!eligible.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-slate-500">
        No payment history yet. Activate a lease and record payments to download
        receipts.
      </p>
    );
  }

  return (
    <div className="divide-y divide-slate-200/80 dark:divide-slate-700/80">
      {eligible.map((lease) => (
        <LeaseInvoicePanel key={lease.id} lease={lease} />
      ))}
    </div>
  );
}
