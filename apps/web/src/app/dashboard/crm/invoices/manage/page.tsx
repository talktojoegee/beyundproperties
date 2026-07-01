'use client';

import { CRM_INVOICE_STATUSES } from '@saas/constants';
import {
  useCrmInvoiceStats,
  useCrmInvoices,
  useHasAccountingAddon,
  usePostCrmInvoiceToLedger,
} from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  cn,
  formatDisplayDate,
  showAlert,
} from '@saas/ui';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  Plus,
  Search,
  Send,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  DATE_PRESET_OPTIONS,
  DatePreset,
  getPresetRange,
} from '../../../../lib/crm-date-utils';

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
};

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
}: {
  label: string;
  value: string | number | React.ReactNode;
  hint?: string;
  icon: typeof FileText;
  tone?: 'brand' | 'blue' | 'emerald' | 'amber' | 'rose';
}) {
  const tones = {
    brand: 'bg-brand-500/10 text-brand-600 ring-brand-500/20',
    blue: 'bg-sky-500/10 text-sky-600 ring-sky-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-600 ring-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-600 ring-rose-500/20',
  };

  return (
    <Card>
      <CardBody className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {value}
          </p>
          {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
        </div>
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1',
            tones[tone],
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardBody>
    </Card>
  );
}

export default function CrmInvoicesManagePage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [preset, setPreset] = useState<DatePreset>('30d');
  const [postingId, setPostingId] = useState<string | null>(null);
  const limit = 20;

  const range = useMemo(() => getPresetRange(preset), [preset]);
  const { hasAccounting } = useHasAccountingAddon();
  const postToLedger = usePostCrmInvoiceToLedger();

  const { data: stats, isLoading: statsLoading } = useCrmInvoiceStats(range);
  const { data, isLoading } = useCrmInvoices({
    page,
    limit,
    status: status || undefined,
    search: search.trim() || undefined,
    ...range,
  });

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All statuses' },
      ...CRM_INVOICE_STATUSES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  const canPostInvoice = (invoiceStatus: string) =>
    invoiceStatus !== 'draft' && invoiceStatus !== 'cancelled';

  const handlePostToLedger = async (
    invoiceId: string,
    invoiceNumber: string,
  ) => {
    setPostingId(invoiceId);
    try {
      const entry = await postToLedger.mutateAsync(invoiceId);
      showAlert({
        title: 'Posted to ledger',
        message: `${invoiceNumber} was recorded as ${entry.entryNumber}.`,
        type: 'success',
      });
    } catch (error) {
      showAlert({
        title: 'Could not post to ledger',
        message:
          error instanceof Error
            ? error.message
            : 'Please try again in a moment.',
        type: 'error',
      });
    } finally {
      setPostingId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Manage invoices"
        description="Search, filter, and review all invoices"
        action={
          <Link href="/dashboard/crm/invoices/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create invoice
            </Button>
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total invoices"
          value={statsLoading ? '—' : (stats?.totalInvoices ?? 0)}
          hint="In selected period"
          icon={FileText}
          tone="brand"
        />
        <StatCard
          label="Outstanding"
          value={
            statsLoading ? (
              '—'
            ) : (
              <CurrencyDisplay value={stats?.outstandingAmount ?? '0'} />
            )
          }
          hint={`${stats?.sentCount ?? 0} sent · ${stats?.overdueCount ?? 0} overdue`}
          icon={Send}
          tone="blue"
        />
        <StatCard
          label="Collected"
          value={
            statsLoading ? (
              '—'
            ) : (
              <CurrencyDisplay value={stats?.paidAmount ?? '0'} />
            )
          }
          hint={`${stats?.paidCount ?? 0} paid invoices`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Partly paid"
          value={statsLoading ? '—' : (stats?.partlyPaidCount ?? 0)}
          hint={`${stats?.draftCount ?? 0} drafts`}
          icon={Wallet}
          tone="amber"
        />
      </div>

      <Card className="mb-6">
        <CardBody className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative md:col-span-2 xl:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search invoice number, title, or customer…"
              className="pl-9"
            />
          </div>
          <SearchableSelect
            value={preset}
            onChange={(value) => {
              setPreset(value as DatePreset);
              setPage(1);
            }}
            options={DATE_PRESET_OPTIONS}
            placeholder="Date range"
          />
          <SearchableSelect
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            options={statusOptions}
            placeholder="Filter by status"
          />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Invoice</Th>
                <Th>Customer</Th>
                <Th>Amount</Th>
                <Th>Status</Th>
                <Th>Due</Th>
                {hasAccounting ? <Th>Journal</Th> : null}
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow
                  colSpan={hasAccounting ? 8 : 7}
                  message="Loading invoices…"
                />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow
                  colSpan={hasAccounting ? 8 : 7}
                  message="No invoices yet"
                />
              ) : (
                data?.data.map((invoice, index) => (
                  <tr key={invoice.id}>
                    <SerialTd index={index} page={page} limit={limit} />
                    <Td>
                      <Link
                        href={`/dashboard/crm/invoices/${invoice.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {invoice.invoiceNumber}
                      </Link>
                      <p className="text-xs text-slate-500">{invoice.title}</p>
                    </Td>
                    <Td>{invoice.contactName ?? invoice.leadTitle ?? '—'}</Td>
                    <Td>
                      <CurrencyDisplay value={invoice.totalAmount} />
                    </Td>
                    <Td>
                      <Badge tone={STATUS_TONES[invoice.status] ?? 'gray'}>
                        {invoice.status}
                      </Badge>
                    </Td>
                    <Td>
                      {invoice.dueDate
                        ? formatDisplayDate(invoice.dueDate)
                        : '—'}
                    </Td>
                    {hasAccounting ? (
                      <Td>
                        {invoice.journalPosted ? (
                          <div>
                            <Badge tone="green">Posted</Badge>
                            {invoice.journalEntryNumber ? (
                              <p className="mt-1 text-xs text-slate-500">
                                {invoice.journalEntryNumber}
                              </p>
                            ) : null}
                          </div>
                        ) : canPostInvoice(invoice.status) ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={postingId === invoice.id}
                            onClick={() =>
                              handlePostToLedger(
                                invoice.id,
                                invoice.invoiceNumber,
                              )
                            }
                          >
                            <BookOpen className="mr-1.5 h-3.5 w-3.5" />
                            Post
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </Td>
                    ) : null}
                    <Td>
                      <Link href={`/dashboard/crm/invoices/${invoice.id}`}>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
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
    </>
  );
}
