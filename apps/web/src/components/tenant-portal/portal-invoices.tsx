'use client';

import { TenantPortalInvoiceDto } from '@saas/types';
import { formatCurrency } from '@saas/ui';
import { Eye } from 'lucide-react';
import Link from 'next/link';
import { useTenantPortalInvoicePage } from '../../lib/tenant-portal';
import {
  LedgerCard,
  SerialCell,
  SerialHead,
  StatusPill,
  SummaryCards,
  ledgerTableClass,
  ledgerView,
  useLedgerControls,
} from './portal-ledger';

const STATUS_LABEL = { paid: 'Paid', partial: 'Partial', due: 'Due' } as const;

function formatWhen(value: string) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function invoiceHref(invoice: TenantPortalInvoiceDto) {
  return `/portal/invoices/${encodeURIComponent(invoice.id)}`;
}

export function TenantPortalInvoicesPage() {
  const controls = useLedgerControls();
  const invoices = useTenantPortalInvoicePage(controls);
  const rows = invoices.data?.items ?? [];
  const summary = invoices.data?.summary;
  const view = ledgerView(
    invoices.data?.page ?? controls.page,
    controls.pageSize,
    invoices.data?.total ?? 0,
  );

  return (
    <div className="min-w-0 space-y-4">
      <SummaryCards
        items={[
          {
            label: 'Invoices',
            value: String(summary?.count ?? 0),
            hint: 'Charges on this tenancy',
          },
          {
            label: 'Billed',
            value: formatCurrency(Number(summary?.billed ?? 0)),
            hint: 'Total raised',
          },
          {
            label: 'Paid',
            value: formatCurrency(Number(summary?.paid ?? 0)),
            hint: 'Recorded against them',
          },
          {
            label: 'Balance',
            value: formatCurrency(Number(summary?.balance ?? 0)),
            hint: 'Still outstanding',
          },
        ]}
      />
      <LedgerCard
        title="Invoice"
        lede="Open an invoice to see the charge, the payments already applied, and the balance still due."
        controls={controls}
        view={view}
        statusOptions={[
          { value: '', label: 'Invoice status' },
          { value: 'paid', label: 'Paid' },
          { value: 'partial', label: 'Partial' },
          { value: 'due', label: 'Due' },
        ]}
        mobile={
          invoices.isLoading ? (
            <p className="px-4 py-8 text-center text-sm text-muted">
              Loading invoices…
            </p>
          ) : rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">
              No invoices match these filters.
            </p>
          ) : (
            <ul>
              {rows.map((invoice, index) => (
                <li key={invoice.id} className="border-t border-line px-4 py-4">
                  <p className="text-xs text-muted">
                    S/N {view.rangeStart + index}
                  </p>
                  <div className="mt-1 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">
                        {invoice.title}
                      </p>
                      <InvoiceNumber invoice={invoice} />
                    </div>
                    <p className="shrink-0 font-semibold text-ink">
                      {formatCurrency(Number(invoice.amount))}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <InvoiceStatus status={invoice.status} />
                    <ViewInvoice invoice={invoice} />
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
              <th className="px-5 py-3 font-medium">Invoice</th>
              <th className="px-3 py-3 font-medium">Charge</th>
              <th className="px-3 py-3 font-medium">Amount</th>
              <th className="px-3 py-3 font-medium">Balance</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-3 py-3 font-medium">Issued</th>
              <th className="px-5 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {invoices.isLoading ? (
              <Empty message="Loading invoices…" />
            ) : rows.length === 0 ? (
              <Empty message="No invoices match these filters." />
            ) : (
              rows.map((invoice, index) => (
                <tr key={invoice.id} className="border-t border-line">
                  <SerialCell value={view.rangeStart + index} />
                  <td className="px-5 py-3.5">
                    <InvoiceNumber invoice={invoice} />
                  </td>
                  <td className="px-3 py-3.5">
                    <p className="text-ink">{invoice.title}</p>
                    <p className="text-xs text-muted">{invoice.description}</p>
                  </td>
                  <td className="px-3 py-3.5 font-semibold text-ink">
                    {formatCurrency(Number(invoice.amount))}
                  </td>
                  <td className="px-3 py-3.5 text-ink-soft">
                    {formatCurrency(Number(invoice.balanceDue))}
                  </td>
                  <td className="px-3 py-3.5">
                    <InvoiceStatus status={invoice.status} />
                  </td>
                  <td className="px-3 py-3.5 text-ink-soft">
                    {formatWhen(invoice.issuedAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <ViewInvoice invoice={invoice} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </LedgerCard>
    </div>
  );
}

function InvoiceNumber({ invoice }: { invoice: TenantPortalInvoiceDto }) {
  return (
    <Link
      href={invoiceHref(invoice)}
      className="font-semibold text-orange underline-offset-2 hover:underline"
    >
      {invoice.number}
    </Link>
  );
}

function ViewInvoice({ invoice }: { invoice: TenantPortalInvoiceDto }) {
  return (
    <Link
      href={invoiceHref(invoice)}
      aria-label={`View ${invoice.number}`}
      title="View invoice"
      className="grid size-9 place-items-center rounded-xl bg-orange-soft text-orange transition hover:bg-orange hover:text-white"
    >
      <Eye className="size-4" />
    </Link>
  );
}

function InvoiceStatus({
  status,
}: {
  status: TenantPortalInvoiceDto['status'];
}) {
  return (
    <StatusPill
      tone={
        status === 'paid'
          ? 'success'
          : status === 'partial'
            ? 'warning'
            : 'danger'
      }
    >
      {STATUS_LABEL[status]}
    </StatusPill>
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
