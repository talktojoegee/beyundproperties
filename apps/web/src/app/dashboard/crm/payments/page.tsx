'use client';

import { CRM_PAYMENT_STATUSES } from '@saas/constants';
import {
  useCrmPaymentStats,
  useCrmPayments,
  useHasAccountingAddon,
  usePostCrmPaymentToLedger,
} from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { CrmPaymentDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  DatePicker,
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
  Clock3,
  Plus,
  Search,
  Wallet,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { PaymentPostLedgerModal } from '../../../../components/crm/payment-post-ledger-modal';
import { getPaymentMethodLabel } from '../../../../lib/crm-utils';
import {
  DATE_PRESET_OPTIONS,
  DatePreset,
  getPresetRange,
} from '../../../lib/crm-date-utils';

const STATUS_TONES: Record<string, 'gray' | 'green' | 'amber' | 'red'> = {
  pending: 'amber',
  completed: 'green',
  failed: 'red',
  refunded: 'gray',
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
  icon: typeof Wallet;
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

export default function CrmPaymentsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [preset, setPreset] = useState<DatePreset>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [useCustomRange, setUseCustomRange] = useState(false);
  const [paymentToPost, setPaymentToPost] = useState<CrmPaymentDto | null>(
    null,
  );
  const limit = 20;

  const presetRange = useMemo(() => getPresetRange(preset), [preset]);
  const range = useMemo(
    () =>
      useCustomRange
        ? {
            dateFrom: customFrom || undefined,
            dateTo: customTo || undefined,
          }
        : presetRange,
    [useCustomRange, customFrom, customTo, presetRange],
  );

  const { hasAccounting } = useHasAccountingAddon();
  const postToLedger = usePostCrmPaymentToLedger();
  const { data: stats, isLoading: statsLoading } = useCrmPaymentStats(range);
  const { data, isLoading } = useCrmPayments({
    page,
    limit,
    status: status || undefined,
    search: search.trim() || undefined,
    ...range,
  });

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All statuses' },
      ...CRM_PAYMENT_STATUSES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  const handlePostToLedger = async () => {
    if (!paymentToPost) {
      return;
    }

    try {
      const entry = await postToLedger.mutateAsync(paymentToPost.id);
      showAlert({
        title: 'Posted to ledger',
        message: `${paymentToPost.reference ?? 'Payment'} was recorded as ${entry.entryNumber}.`,
        type: 'success',
      });
      setPaymentToPost(null);
    } catch (error) {
      showAlert({
        title: 'Could not post to ledger',
        message:
          error instanceof Error
            ? error.message
            : 'Please try again in a moment.',
        type: 'error',
      });
    }
  };

  return (
    <>
      <PageHeader
        title="Payments"
        description="Track money in — every transfer, card payment, and cash receipt"
        action={
          <Link href="/dashboard/crm/payments/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Record payment
            </Button>
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total payments"
          value={statsLoading ? '—' : (stats?.totalPayments ?? 0)}
          hint="In selected period"
          icon={Wallet}
          tone="brand"
        />
        <StatCard
          label="Collected"
          value={
            statsLoading ? (
              '—'
            ) : (
              <CurrencyDisplay value={stats?.totalCollected ?? '0'} />
            )
          }
          hint={`${stats?.completedCount ?? 0} completed`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Pending"
          value={
            statsLoading ? (
              '—'
            ) : (
              <CurrencyDisplay value={stats?.pendingAmount ?? '0'} />
            )
          }
          hint={`${stats?.pendingCount ?? 0} awaiting clearance`}
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          label="Failed / refunded"
          value={
            statsLoading
              ? '—'
              : (stats?.failedCount ?? 0) + (stats?.refundedCount ?? 0)
          }
          hint={`${stats?.failedCount ?? 0} failed · ${stats?.refundedCount ?? 0} refunded`}
          icon={XCircle}
          tone="rose"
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
              placeholder="Search reference or invoice number…"
              className="pl-9"
            />
          </div>
          <SearchableSelect
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            options={statusOptions}
            placeholder="Filter by status"
          />
          <SearchableSelect
            value={useCustomRange ? 'custom' : preset}
            onChange={(value) => {
              if (value === 'custom') {
                setUseCustomRange(true);
              } else {
                setUseCustomRange(false);
                setPreset(value as DatePreset);
              }
              setPage(1);
            }}
            options={[
              ...DATE_PRESET_OPTIONS,
              { value: 'custom', label: 'Custom range' },
            ]}
            placeholder="Date range"
          />
          {useCustomRange ? (
            <>
              <DatePicker
                value={customFrom}
                onChange={(value) => {
                  setCustomFrom(value);
                  setPage(1);
                }}
                placeholder="From date"
              />
              <DatePicker
                value={customTo}
                onChange={(value) => {
                  setCustomTo(value);
                  setPage(1);
                }}
                placeholder="To date"
                min={customFrom || undefined}
              />
            </>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Reference</Th>
                <Th>Invoice</Th>
                <Th>Amount</Th>
                <Th>Method</Th>
                <Th>Status</Th>
                <Th>Date</Th>
                {hasAccounting ? <Th>Journal</Th> : null}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow
                  colSpan={hasAccounting ? 8 : 7}
                  message="Loading payments…"
                />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow
                  colSpan={hasAccounting ? 8 : 7}
                  message="No payments recorded yet"
                />
              ) : (
                data?.data.map((payment, index) => (
                  <tr key={payment.id}>
                    <SerialTd index={index} page={page} limit={limit} />
                    <Td>{payment.reference ?? '—'}</Td>
                    <Td>
                      {payment.invoiceId ? (
                        <Link
                          href={`/dashboard/crm/invoices/${payment.invoiceId}`}
                          className="text-brand-600 hover:text-brand-700"
                        >
                          {payment.invoiceNumber}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td>
                      <CurrencyDisplay value={payment.amount} />
                    </Td>
                    <Td>{getPaymentMethodLabel(payment.method)}</Td>
                    <Td>
                      <Badge tone={STATUS_TONES[payment.status] ?? 'gray'}>
                        {payment.status}
                      </Badge>
                    </Td>
                    <Td>
                      {payment.paidAt ? formatDisplayDate(payment.paidAt) : '—'}
                    </Td>
                    {hasAccounting ? (
                      <Td>
                        {payment.journalPosted ? (
                          <div>
                            <Badge tone="green">Posted</Badge>
                            {payment.journalEntryNumber ? (
                              <p className="mt-1 text-xs text-slate-500">
                                {payment.journalEntryNumber}
                              </p>
                            ) : null}
                          </div>
                        ) : payment.status === 'completed' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={postToLedger.isPending}
                            onClick={() => setPaymentToPost(payment)}
                          >
                            <BookOpen className="mr-1.5 h-3.5 w-3.5" />
                            Post
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </Td>
                    ) : null}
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

      <PaymentPostLedgerModal
        payment={paymentToPost}
        open={Boolean(paymentToPost)}
        posting={postToLedger.isPending}
        onClose={() => setPaymentToPost(null)}
        onConfirm={() => void handlePostToLedger()}
      />
    </>
  );
}
