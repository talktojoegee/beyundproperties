'use client';

import {
  useAccountingPendingPostings,
  useAccountingPendingPostingsSummary,
  useAccountingSettings,
  usePostCrmInvoiceToLedger,
  usePostCrmPaymentToLedger,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  ColorStatCard,
  CurrencyDisplay,
  Dialog,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatDisplayDate,
  showAlert,
} from '@saas/ui';
import { AccountingPendingPostingDto } from '@saas/types';
import { BookOpen, FileText, Search, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AccountingAddonGate } from '../../../../components/accounting/accounting-addon-gate';

const TYPE_OPTIONS = [
  { value: '', label: 'All transactions' },
  { value: 'crm_invoice', label: 'Invoices' },
  { value: 'crm_payment', label: 'Payments' },
];

const STATUS_TONES: Record<
  string,
  'gray' | 'blue' | 'green' | 'amber' | 'red'
> = {
  draft: 'gray',
  sent: 'blue',
  partly_paid: 'amber',
  paid: 'green',
  overdue: 'amber',
  cancelled: 'red',
  pending: 'amber',
  completed: 'green',
  failed: 'red',
  refunded: 'gray',
};

function sourceLabel(sourceType: AccountingPendingPostingDto['sourceType']) {
  return sourceType === 'crm_invoice' ? 'Invoice' : 'Payment';
}

function PendingPostingReviewModal({
  item,
  open,
  posting,
  settings,
  onClose,
  onConfirm,
}: {
  item: AccountingPendingPostingDto | null;
  open: boolean;
  posting?: boolean;
  settings?: {
    cashAccount?: { code: string; name: string } | null;
    accountsReceivableAccount?: { code: string; name: string } | null;
    revenueAccount?: { code: string; name: string } | null;
    vatAccount?: { code: string; name: string } | null;
    discountAccount?: { code: string; name: string } | null;
  };
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!item) return null;

  const cash = settings?.cashAccount;
  const ar = settings?.accountsReceivableAccount;
  const revenue = settings?.revenueAccount;
  const vat = settings?.vatAccount;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Post ${sourceLabel(item.sourceType).toLowerCase()} to ledger`}
      description="Review this transaction before creating the journal entry."
      size="lg"
    >
      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase text-slate-500">Reference</dt>
              <dd className="mt-1 font-medium">{item.reference}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-500">Type</dt>
              <dd className="mt-1">{sourceLabel(item.sourceType)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-500">Customer</dt>
              <dd className="mt-1">{item.customerName ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-500">Date</dt>
              <dd className="mt-1">
                {formatDisplayDate(item.transactionDate)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase text-slate-500">Description</dt>
              <dd className="mt-1">{item.description}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-500">Amount</dt>
              <dd className="mt-1 font-semibold">
                <CurrencyDisplay amount={item.amount} />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-500">Status</dt>
              <dd className="mt-1">
                <Badge tone={STATUS_TONES[item.status] ?? 'gray'}>
                  {item.status}
                </Badge>
              </dd>
            </div>
          </dl>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Posting preview</h3>
          <p className="mb-3 text-sm text-slate-500">
            Uses your configured default accounts from{' '}
            <Link
              href="/dashboard/accounting/settings"
              className="font-medium text-brand-600 hover:text-brand-700"
            >
              accounting settings
            </Link>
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
                {item.sourceType === 'crm_payment' ? (
                  <>
                    <tr>
                      <td className="px-4 py-3">
                        {cash ? `${cash.code} · ${cash.name}` : 'Cash account'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <CurrencyDisplay amount={item.amount} />
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">—</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">
                        {ar ? `${ar.code} · ${ar.name}` : 'Accounts receivable'}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">—</td>
                      <td className="px-4 py-3 text-right">
                        <CurrencyDisplay amount={item.amount} />
                      </td>
                    </tr>
                  </>
                ) : (
                  <>
                    <tr>
                      <td className="px-4 py-3">
                        {ar ? `${ar.code} · ${ar.name}` : 'Accounts receivable'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <CurrencyDisplay amount={item.amount} />
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">—</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">
                        {revenue
                          ? `${revenue.code} · ${revenue.name}`
                          : 'Revenue'}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">—</td>
                      <td className="px-4 py-3 text-right">
                        <CurrencyDisplay amount={item.amount} />
                      </td>
                    </tr>
                    {vat ? (
                      <tr>
                        <td className="px-4 py-3">
                          {vat.code} · {vat.name}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-400">
                          —
                        </td>
                        <td className="px-4 py-3 text-right text-slate-400">
                          —
                        </td>
                      </tr>
                    ) : null}
                  </>
                )}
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

export default function AccountingPendingPostingsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sourceType, setSourceType] = useState('');
  const [selected, setSelected] = useState<AccountingPendingPostingDto | null>(
    null,
  );
  const limit = 20;

  const { data: summary } = useAccountingPendingPostingsSummary(true);
  const { data: settings } = useAccountingSettings(true);
  const { data, isLoading } = useAccountingPendingPostings(
    {
      page,
      limit,
      search: search.trim() || undefined,
      sourceType:
        sourceType === 'crm_invoice' || sourceType === 'crm_payment'
          ? sourceType
          : undefined,
    },
    true,
  );

  const postInvoice = usePostCrmInvoiceToLedger();
  const postPayment = usePostCrmPaymentToLedger();
  const posting = postInvoice.isPending || postPayment.isPending;

  const stats = useMemo(
    () => ({
      total: summary?.totalCount ?? 0,
      invoices: summary?.invoiceCount ?? 0,
      payments: summary?.paymentCount ?? 0,
    }),
    [summary],
  );

  async function handlePost(item: AccountingPendingPostingDto) {
    try {
      if (item.sourceType === 'crm_invoice') {
        await postInvoice.mutateAsync(item.id);
      } else {
        await postPayment.mutateAsync(item.id);
      }
      setSelected(null);
      showAlert({ type: 'success', message: 'Posted to the ledger.' });
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Could not post to ledger',
        message: error instanceof Error ? error.message : 'Posting failed',
      });
    }
  }

  return (
    <AccountingAddonGate
      title="Pending postings"
      description="CRM invoices and payments that have not been recorded in the general ledger yet"
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <ColorStatCard
          label="Total pending"
          value={stats.total}
          hint="Awaiting ledger posting"
          color="amber"
          icon={<BookOpen className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Invoices"
          value={stats.invoices}
          hint="Sent, paid, or overdue"
          color="blue"
          icon={<FileText className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Payments"
          value={stats.payments}
          hint="Completed receipts"
          color="emerald"
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>

      <Card className="mb-6">
        <CardBody className="grid gap-4 md:grid-cols-2">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search reference, customer, or description…"
              className="pl-9"
            />
          </div>
          <SearchableSelect
            value={sourceType}
            onChange={(value) => {
              setSourceType(value);
              setPage(1);
            }}
            options={TYPE_OPTIONS}
            placeholder="Transaction type"
          />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Type</Th>
                <Th>Reference</Th>
                <Th>Customer</Th>
                <Th>Amount</Th>
                <Th>Date</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={8} message="Loading pending transactions…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow
                  colSpan={8}
                  message="All monetary transactions are posted to the ledger."
                />
              ) : (
                data?.data.map((item, index) => (
                  <tr key={`${item.sourceType}-${item.id}`}>
                    <SerialTd index={index} page={page} limit={limit} />
                    <Td>
                      <Badge
                        tone={
                          item.sourceType === 'crm_invoice' ? 'blue' : 'green'
                        }
                      >
                        {sourceLabel(item.sourceType)}
                      </Badge>
                    </Td>
                    <Td>
                      <div>
                        <p className="font-medium">{item.reference}</p>
                        <p className="text-xs text-slate-500">
                          {item.description}
                        </p>
                      </div>
                    </Td>
                    <Td>{item.customerName ?? '—'}</Td>
                    <Td>
                      <CurrencyDisplay amount={item.amount} />
                    </Td>
                    <Td>{formatDisplayDate(item.transactionDate)}</Td>
                    <Td>
                      <Badge tone={STATUS_TONES[item.status] ?? 'gray'}>
                        {item.status}
                      </Badge>
                    </Td>
                    <Td>
                      <div className="flex gap-1">
                        {item.sourceType === 'crm_invoice' ? (
                          <Link href={`/dashboard/crm/invoices/${item.id}`}>
                            <Button variant="ghost" size="sm">
                              View
                            </Button>
                          </Link>
                        ) : item.invoiceId ? (
                          <Link
                            href={`/dashboard/crm/invoices/${item.invoiceId}`}
                          >
                            <Button variant="ghost" size="sm">
                              View
                            </Button>
                          </Link>
                        ) : null}
                        <Button
                          size="sm"
                          onClick={() => setSelected(item)}
                          disabled={posting}
                        >
                          <BookOpen className="h-4 w-4" />
                          Post
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      {data?.meta ? (
        <div className="mt-4">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <PendingPostingReviewModal
        item={selected}
        open={Boolean(selected)}
        posting={posting}
        settings={settings ?? undefined}
        onClose={() => setSelected(null)}
        onConfirm={() => {
          if (selected) {
            void handlePost(selected);
          }
        }}
      />
    </AccountingAddonGate>
  );
}
