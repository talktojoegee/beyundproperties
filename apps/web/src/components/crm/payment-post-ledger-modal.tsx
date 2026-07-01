'use client';

import { CrmPaymentDto } from '@saas/types';
import {
  Badge,
  Button,
  CurrencyDisplay,
  Dialog,
  formatDisplayDate,
} from '@saas/ui';
import { BookOpen } from 'lucide-react';
import Link from 'next/link';
import { getPaymentMethodLabel } from '../../lib/crm-utils';

const STATUS_TONES: Record<string, 'gray' | 'green' | 'amber' | 'red'> = {
  pending: 'amber',
  completed: 'green',
  failed: 'red',
  refunded: 'gray',
};

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900 dark:text-slate-100 sm:text-right">
        {children}
      </dd>
    </div>
  );
}

export function PaymentPostLedgerModal({
  payment,
  open,
  posting,
  onClose,
  onConfirm,
}: {
  payment: CrmPaymentDto | null;
  open: boolean;
  posting?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!payment) {
    return null;
  }

  const customer = payment.contactName ?? payment.leadTitle ?? null;
  const invoiceRef = payment.invoiceNumber ?? payment.reference ?? 'Payment';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Post payment to ledger"
      description="Review this payment before recording it in the general journal."
      size="lg"
    >
      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Payment details
          </h3>
          <dl className="space-y-3">
            <DetailRow label="Reference">{payment.reference ?? '—'}</DetailRow>
            <DetailRow label="Invoice">
              {payment.invoiceId ? (
                <Link
                  href={`/dashboard/crm/invoices/${payment.invoiceId}`}
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  {payment.invoiceNumber}
                </Link>
              ) : (
                '—'
              )}
            </DetailRow>
            <DetailRow label="Customer">{customer ?? '—'}</DetailRow>
            <DetailRow label="Amount">
              <CurrencyDisplay
                value={payment.amount}
                className="font-semibold"
              />
            </DetailRow>
            <DetailRow label="Method">
              {getPaymentMethodLabel(payment.method)}
            </DetailRow>
            <DetailRow label="Status">
              <Badge tone={STATUS_TONES[payment.status] ?? 'gray'}>
                {payment.status}
              </Badge>
            </DetailRow>
            <DetailRow label="Paid on">
              {payment.paidAt ? formatDisplayDate(payment.paidAt) : '—'}
            </DetailRow>
            {payment.notes ? (
              <DetailRow label="Notes">{payment.notes}</DetailRow>
            ) : null}
          </dl>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Journal entry preview
          </h3>
          <p className="mb-3 text-sm text-slate-500">
            This will create a balanced double-entry posting for{' '}
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {invoiceRef}
            </span>
            .
          </p>
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-2 font-medium">Account</th>
                  <th className="px-4 py-2 text-right font-medium">Debit</th>
                  <th className="px-4 py-2 text-right font-medium">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                <tr>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      1010 · Cash & Bank
                    </p>
                    <p className="text-xs text-slate-500">
                      Receipt — {invoiceRef}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <CurrencyDisplay value={payment.amount} />
                  </td>
                  <td className="px-4 py-3 text-right text-slate-400">—</td>
                </tr>
                <tr>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      1100 · Accounts Receivable
                    </p>
                    <p className="text-xs text-slate-500">
                      Payment applied — {invoiceRef}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-400">—</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <CurrencyDisplay value={payment.amount} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={posting}>
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={posting}>
            <BookOpen className="mr-2 h-4 w-4" />
            {posting ? 'Posting…' : 'Post to ledger'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
