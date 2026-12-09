'use client';

import { ApiError } from '@saas/api-client';
import { LeasePaymentDto, TenantPortalDocumentFileDto } from '@saas/types';
import { formatCurrency } from '@saas/ui';
import { Download, Eye } from 'lucide-react';
import { useState } from 'react';
import {
  useTenantPortalPaymentPage,
  useTenantPortalPaymentReceipt,
} from '../../lib/tenant-portal';
import { PortalFileModal, RecordNumber } from './portal-file-modal';
import { openPortalFile } from './portal-file';
import {
  LedgerCard,
  RowAction,
  SerialCell,
  SerialHead,
  StatusPill,
  SummaryCards,
  ledgerTableClass,
  ledgerView,
  useLedgerControls,
} from './portal-ledger';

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

function transactionId(id: string) {
  return `TXN-${id.replace(/-/g, '').slice(-6).toUpperCase()}`;
}

function formatWhen(value: string) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function TenantPortalPaymentsPage() {
  const controls = useLedgerControls();
  const payments = useTenantPortalPaymentPage(controls);
  const receipt = useTenantPortalPaymentReceipt();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    title: string;
    file: TenantPortalDocumentFileDto;
  } | null>(null);
  const rows = payments.data?.items ?? [];
  const summary = payments.data?.summary;
  const view = ledgerView(
    payments.data?.page ?? controls.page,
    controls.pageSize,
    payments.data?.total ?? 0,
  );

  async function open(payment: LeasePaymentDto, mode: 'view' | 'download') {
    setError(null);
    setBusy(`${payment.id}:${mode}`);
    try {
      const file = await receipt.mutateAsync(payment.id);
      if (mode === 'download') {
        openPortalFile(file, 'download');
      } else {
        setPreview({ title: transactionId(payment.id), file });
      }
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'This receipt could not be opened.',
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <SummaryCards
        items={[
          {
            label: 'Recorded',
            value: String(summary?.count ?? 0),
            hint: 'Payments on this tenancy',
          },
          {
            label: 'Received',
            value: formatCurrency(Number(summary?.totalAmount ?? 0)),
            hint: 'All posted receipts',
          },
          {
            label: 'Balance',
            value: formatCurrency(Number(summary?.balanceDue ?? 0)),
            hint: 'Still to record',
          },
          {
            label: 'Latest',
            value: summary?.latestPaidAt
              ? formatWhen(summary.latestPaidAt)
              : '—',
            hint: summary?.latestPaidAt ? 'Most recent receipt' : 'None yet',
          },
        ]}
      />
      {error ? (
        <p className="rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
          {error}
        </p>
      ) : null}
      <LedgerCard
        title="Payments"
        lede="Track rent recorded for this tenancy. Receipts are posted by your property manager."
        controls={controls}
        view={view}
        statusOptions={[
          { value: '', label: 'Payment status' },
          { value: 'successful', label: 'Successful' },
        ]}
        mobile={
          payments.isLoading ? (
            <p className="px-4 py-8 text-center text-sm text-muted">
              Loading payments…
            </p>
          ) : rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">
              No payments match these filters.
            </p>
          ) : (
            <ul>
              {rows.map((payment, index) => (
                <li key={payment.id} className="border-t border-line px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-muted">
                        S/N {view.rangeStart + index}
                      </p>
                      <RecordNumber
                        disabled={busy !== null}
                        onClick={() => open(payment, 'view')}
                      >
                        {transactionId(payment.id)}
                      </RecordNumber>
                      <p className="text-sm text-muted">
                        {TYPE_LABEL[payment.type] ?? payment.type} ·{' '}
                        {METHOD_LABEL[payment.method] ?? payment.method}
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold text-ink">
                      {formatCurrency(Number(payment.amount))}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <StatusPill tone="success">Successful</StatusPill>
                    <div className="flex gap-2">
                      <RowAction
                        label="View receipt"
                        disabled={busy !== null}
                        onClick={() => open(payment, 'view')}
                      >
                        <Eye className="size-4" />
                      </RowAction>
                      <RowAction
                        label="Download receipt"
                        disabled={busy !== null}
                        onClick={() => open(payment, 'download')}
                      >
                        <Download className="size-4" />
                      </RowAction>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      >
        <table className={ledgerTableClass()}>
          <thead>
            <tr className="text-xs tracking-wide text-muted uppercase">
              <SerialHead />
              <th className="px-5 py-3 font-medium">Transaction</th>
              <th className="px-3 py-3 font-medium">Type</th>
              <th className="px-3 py-3 font-medium">Method</th>
              <th className="px-3 py-3 font-medium">Amount</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-3 py-3 font-medium">Date</th>
              <th className="px-5 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {payments.isLoading ? (
              <Empty message="Loading payments…" />
            ) : rows.length === 0 ? (
              <Empty message="No payments match these filters." />
            ) : (
              rows.map((payment, index) => (
                <tr key={payment.id} className="border-t border-line">
                  <SerialCell value={view.rangeStart + index} />
                  <td className="px-5 py-3.5">
                    <RecordNumber
                      disabled={busy !== null}
                      onClick={() => open(payment, 'view')}
                    >
                      {transactionId(payment.id)}
                    </RecordNumber>
                    <p className="text-xs text-muted">
                      {payment.reference || 'No reference'}
                    </p>
                  </td>
                  <td className="px-3 py-3.5 text-ink-soft">
                    {TYPE_LABEL[payment.type] ?? payment.type}
                  </td>
                  <td className="px-3 py-3.5 text-ink-soft">
                    {METHOD_LABEL[payment.method] ?? payment.method}
                  </td>
                  <td className="px-3 py-3.5 font-semibold text-ink">
                    {formatCurrency(Number(payment.amount))}
                  </td>
                  <td className="px-3 py-3.5">
                    <StatusPill tone="success">Successful</StatusPill>
                  </td>
                  <td className="px-3 py-3.5 text-ink-soft">
                    {formatWhen(payment.paidAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-2">
                      <RowAction
                        label="View receipt"
                        disabled={busy !== null}
                        onClick={() => open(payment, 'view')}
                      >
                        <Eye className="size-4" />
                      </RowAction>
                      <RowAction
                        label="Download receipt"
                        disabled={busy !== null}
                        onClick={() => open(payment, 'download')}
                      >
                        <Download className="size-4" />
                      </RowAction>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </LedgerCard>
      {preview ? (
        <PortalFileModal
          title={preview.title}
          payload={preview.file}
          onClose={() => setPreview(null)}
        />
      ) : null}
    </div>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <tr>
      <td colSpan={8} className="px-5 py-10 text-center text-sm text-muted">
        {message}
      </td>
    </tr>
  );
}
