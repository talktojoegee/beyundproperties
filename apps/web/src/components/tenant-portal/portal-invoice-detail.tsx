'use client';

import { ApiError } from '@saas/api-client';
import { formatCurrency } from '@saas/ui';
import { ArrowLeft, Download } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { buttonClass } from '../desk/ui';
import {
  loadPaystackScript,
  openPaystackPopup,
} from '../../lib/paystack-inline';
import {
  useConfirmPortalInvoicePayment,
  useStartPortalInvoicePayment,
  useTenantPortalInvoice,
  useTenantPortalInvoiceFile,
} from '../../lib/tenant-portal';
import { openPortalFile } from './portal-file';
import { StatusPill } from './portal-ledger';

const STATUS_LABEL = { paid: 'Paid', partial: 'Partial', due: 'Due' } as const;

const METHOD_LABEL: Record<string, string> = {
  cash: 'Cash',
  bank_transfer: 'Bank transfer',
  card: 'Card',
  cheque: 'Cheque',
  other: 'Other',
};

function formatWhen(value: string) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function money(value: string) {
  return formatCurrency(Number(value));
}

export function TenantPortalInvoiceDetail({
  invoiceId,
}: {
  invoiceId: string;
}) {
  const invoice = useTenantPortalInvoice(invoiceId);
  const file = useTenantPortalInvoiceFile();
  const startPay = useStartPortalInvoicePayment(invoiceId);
  const confirmPay = useConfirmPortalInvoicePayment(invoiceId);
  const [error, setError] = useState<string | null>(null);
  const [showHowToPay, setShowHowToPay] = useState(false);
  const detail = invoice.data;
  const outstanding = Number(detail?.invoice.balanceDue ?? 0) > 0.009;
  const paying = startPay.isPending || confirmPay.isPending || file.isPending;

  async function download() {
    setError(null);
    try {
      openPortalFile(await file.mutateAsync(invoiceId), 'download');
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'This invoice could not be downloaded.',
      );
    }
  }

  async function pay() {
    if (!detail) return;
    setError(null);
    if (!detail.onlinePayment) {
      setShowHowToPay(true);
      return;
    }
    try {
      const session = await startPay.mutateAsync();
      await loadPaystackScript();
      openPaystackPopup({
        accessCode: session.accessCode,
        onSuccess: async (reference) => {
          try {
            await confirmPay.mutateAsync(reference);
            setShowHowToPay(false);
          } catch (cause) {
            setError(
              cause instanceof ApiError
                ? cause.message
                : 'The payment could not be recorded.',
            );
          }
        },
      });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Online payment could not be started.',
      );
    }
  }

  if (invoice.isLoading) {
    return <p className="text-sm text-muted">Loading invoice…</p>;
  }

  if (!detail) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
          {invoice.error instanceof ApiError
            ? invoice.error.message
            : 'This invoice could not be opened.'}
        </p>
      </div>
    );
  }

  const bill = detail.invoice;

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass('line', 'h-10')}
            onClick={() => void download()}
            disabled={paying}
          >
            <Download className="size-4" />
            Download
          </button>
          {outstanding ? (
            <button
              type="button"
              className={buttonClass('primary', 'h-10')}
              onClick={() => void pay()}
              disabled={paying}
            >
              Pay {money(bill.balanceDue)}
            </button>
          ) : null}
        </div>
      </div>
      {error ? (
        <p className="rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
          {error}
        </p>
      ) : null}
      {showHowToPay && outstanding ? (
        <section className="desk-card px-5 py-4 text-sm text-ink-soft">
          <p className="font-semibold text-ink">Pay {money(bill.balanceDue)}</p>
          <p className="mt-1">
            Card payment is not turned on for {detail.from.name}. Send the
            balance to your property manager and they will record it against{' '}
            {bill.number}.
          </p>
          {detail.from.phone || detail.from.email ? (
            <p className="mt-2">
              {[detail.from.phone, detail.from.email]
                .filter(Boolean)
                .join(' · ')}
            </p>
          ) : null}
        </section>
      ) : null}
      <article className="desk-card overflow-hidden">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-8">
          <div>
            <p className="font-serif text-2xl text-ink">{detail.from.name}</p>
            <PartyLines party={detail.from} />
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs tracking-[0.16em] text-muted uppercase">
              Invoice
            </p>
            <h2 className="font-serif text-2xl text-ink">{bill.number}</h2>
            <div className="mt-2 sm:flex sm:justify-end">
              <StatusPill
                tone={
                  bill.status === 'paid'
                    ? 'success'
                    : bill.status === 'partial'
                      ? 'warning'
                      : 'danger'
                }
              >
                {STATUS_LABEL[bill.status]}
              </StatusPill>
            </div>
          </div>
        </header>
        <div className="grid gap-6 px-5 py-5 sm:grid-cols-3 sm:px-8">
          <div>
            <p className="text-xs tracking-wide text-muted uppercase">
              Bill to
            </p>
            <p className="mt-1 font-semibold text-ink">{detail.billTo.name}</p>
            <PartyLines party={detail.billTo} />
          </div>
          <div>
            <p className="text-xs tracking-wide text-muted uppercase">
              Property
            </p>
            <p className="mt-1 font-semibold text-ink">{detail.propertyName}</p>
            <p className="text-sm text-ink-soft">Unit {detail.unitNumber}</p>
          </div>
          <div>
            <p className="text-xs tracking-wide text-muted uppercase">Issued</p>
            <p className="mt-1 font-semibold text-ink">
              {formatWhen(bill.issuedAt)}
            </p>
          </div>
        </div>
        <div className="overflow-x-auto px-5 pb-2 sm:px-8">
          <table className="w-full min-w-[32rem] text-sm">
            <thead>
              <tr className="border-y border-line text-xs tracking-wide text-muted uppercase">
                <th className="py-3 text-left font-medium">Description</th>
                <th className="px-3 py-3 text-right font-medium">Qty</th>
                <th className="px-3 py-3 text-right font-medium">Rate</th>
                <th className="py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {detail.lines.map((line) => (
                <tr key={line.description} className="border-b border-line">
                  <td className="py-3 text-ink">{line.description}</td>
                  <td className="px-3 py-3 text-right text-ink-soft">
                    {line.quantity}
                  </td>
                  <td className="px-3 py-3 text-right text-ink-soft">
                    {money(line.unitAmount)}
                  </td>
                  <td className="py-3 text-right font-semibold text-ink">
                    {money(line.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end px-5 py-5 sm:px-8">
          <dl className="w-full max-w-xs space-y-2 text-sm">
            <Total label="Subtotal" value={money(bill.amount)} />
            <Total label="Amount paid" value={money(bill.amountPaid)} />
            <div className="flex items-center justify-between border-t border-line pt-2">
              <dt className="font-semibold text-ink">Balance due</dt>
              <dd className="font-serif text-xl text-ink">
                {money(bill.balanceDue)}
              </dd>
            </div>
          </dl>
        </div>
        <section className="border-t border-line px-5 py-5 sm:px-8">
          <h3 className="text-sm font-semibold text-ink">Payments applied</h3>
          {detail.payments.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No payment has been recorded against this invoice.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {detail.payments.map((payment) => (
                <li
                  key={`${payment.paidAt}-${payment.reference ?? payment.amount}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                >
                  <div>
                    <p className="text-ink">
                      {METHOD_LABEL[payment.method] ?? payment.method}
                    </p>
                    <p className="text-xs text-muted">
                      {formatWhen(payment.paidAt)}
                      {payment.reference ? ` · ${payment.reference}` : ''}
                    </p>
                  </div>
                  <p className="font-semibold text-ink">
                    {money(payment.amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </article>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/portal/invoices"
      className="inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-ink"
    >
      <ArrowLeft className="size-4" />
      Invoices
    </Link>
  );
}

function PartyLines({
  party,
}: {
  party: { email: string | null; phone: string | null; address: string | null };
}) {
  const lines = [party.address, party.phone, party.email].filter(Boolean);
  if (lines.length === 0) return null;
  return (
    <div className="mt-1 space-y-0.5 text-sm text-ink-soft">
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}
