'use client';

import {
  useAccountingPendingPostings,
  useAccountingPendingPostingsSummary,
  useAccountingSettings,
  useHasPayrollAddon,
  usePayrollSettings,
  usePostCrmInvoiceToLedger,
  usePostCrmPaymentToLedger,
  usePostLeasePaymentToLedger,
  usePostPayrollRunToLedger,
  usePostProjectExpenseToLedger,
  usePostProjectIncomeToLedger,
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
import {
  BookOpen,
  Calculator,
  FileText,
  FolderKanban,
  Search,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { AccountingAddonGate } from '../../../../components/accounting/accounting-addon-gate';

const TYPE_OPTIONS = [
  { value: '', label: 'All transactions' },
  { value: 'crm_invoice', label: 'CRM invoices' },
  { value: 'crm_payment', label: 'CRM payments' },
  { value: 'project_expense', label: 'Project expenses' },
  { value: 'project_income', label: 'Project income' },
  { value: 'payroll_run', label: 'Payroll runs' },
  { value: 'lease_payment', label: 'Lease rent payments' },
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
  approved: 'blue',
  received: 'green',
};

function sourceLabel(sourceType: AccountingPendingPostingDto['sourceType']) {
  switch (sourceType) {
    case 'crm_invoice':
      return 'Invoice';
    case 'crm_payment':
      return 'Payment';
    case 'project_expense':
      return 'Project expense';
    case 'project_income':
      return 'Project income';
    case 'payroll_run':
      return 'Payroll run';
    case 'lease_payment':
      return 'Lease payment';
    default:
      return 'Transaction';
  }
}

function sourceBadgeTone(
  sourceType: AccountingPendingPostingDto['sourceType'],
): 'gray' | 'blue' | 'green' | 'amber' | 'red' | 'brand' {
  switch (sourceType) {
    case 'crm_invoice':
      return 'blue';
    case 'crm_payment':
      return 'green';
    case 'project_expense':
      return 'amber';
    case 'project_income':
      return 'brand';
    case 'payroll_run':
      return 'indigo';
    case 'lease_payment':
      return 'green';
    default:
      return 'gray';
  }
}

function PendingPostingReviewModal({
  item,
  open,
  posting,
  settings,
  payrollSettings,
  onClose,
  onConfirm,
}: {
  item: AccountingPendingPostingDto | null;
  open: boolean;
  posting?: boolean;
  settings?: {
    cashAccount?: { code: string; name: string } | null;
    accountsReceivableAccount?: { code: string; name: string } | null;
    accountsPayableAccount?: { code: string; name: string } | null;
    revenueAccount?: { code: string; name: string } | null;
    expenseAccount?: { code: string; name: string } | null;
    vatAccount?: { code: string; name: string } | null;
    discountAccount?: { code: string; name: string } | null;
  };
  payrollSettings?: {
    glSalaryExpense: string | null;
    glSalaryPayable: string | null;
    glPayePayable: string | null;
    glPensionPayable: string | null;
    glNhfPayable: string | null;
    glNhisPayable: string | null;
  };
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!item) return null;

  const cash = settings?.cashAccount;
  const ar = settings?.accountsReceivableAccount;
  const ap = settings?.accountsPayableAccount;
  const revenue = settings?.revenueAccount;
  const expense = settings?.expenseAccount;
  const vat = settings?.vatAccount;
  const counterpartyLabel =
    item.sourceType === 'project_expense' ||
    item.sourceType === 'project_income'
      ? 'Vendor / payer'
      : 'Customer';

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
              <dt className="text-xs uppercase text-slate-500">
                {counterpartyLabel}
              </dt>
              <dd className="mt-1">{item.customerName ?? '—'}</dd>
            </div>
            {item.projectName ? (
              <div>
                <dt className="text-xs uppercase text-slate-500">Project</dt>
                <dd className="mt-1">{item.projectName}</dd>
              </div>
            ) : null}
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
            {item.sourceType === 'payroll_run' ? (
              <>
                Uses payroll GL mappings from{' '}
                <Link
                  href="/dashboard/payroll/settings"
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  payroll settings
                </Link>
                .
              </>
            ) : (
              <>
                Uses your configured default accounts from{' '}
                <Link
                  href="/dashboard/accounting/settings"
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  accounting settings
                </Link>
                .
              </>
            )}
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
                ) : item.sourceType === 'project_expense' ? (
                  <>
                    <tr>
                      <td className="px-4 py-3">
                        {expense
                          ? `${expense.code} · ${expense.name}`
                          : 'Expense account'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <CurrencyDisplay amount={item.amount} />
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">—</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">
                        {item.paymentMethod === 'cash'
                          ? cash
                            ? `${cash.code} · ${cash.name}`
                            : 'Cash account'
                          : ap
                            ? `${ap.code} · ${ap.name}`
                            : 'Accounts payable'}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">—</td>
                      <td className="px-4 py-3 text-right">
                        <CurrencyDisplay amount={item.amount} />
                      </td>
                    </tr>
                  </>
                ) : item.sourceType === 'payroll_run' ? (
                  <>
                    <tr>
                      <td className="px-4 py-3">
                        {payrollSettings?.glSalaryExpense ?? 'Salary expense'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <CurrencyDisplay amount={item.amount} />
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">—</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">
                        {payrollSettings?.glSalaryPayable ?? 'Salaries payable'}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">—</td>
                      <td className="px-4 py-3 text-right text-slate-400">
                        Net pay
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">
                        {payrollSettings?.glPayePayable ?? 'PAYE payable'}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">—</td>
                      <td className="px-4 py-3 text-right text-slate-400">
                        PAYE
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">
                        {payrollSettings?.glPensionPayable ?? 'Pension payable'}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">—</td>
                      <td className="px-4 py-3 text-right text-slate-400">
                        Pension
                      </td>
                    </tr>
                  </>
                ) : item.sourceType === 'project_income' ? (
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
                        {revenue
                          ? `${revenue.code} · ${revenue.name}`
                          : 'Revenue'}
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

function AccountingPendingPostingsPage() {
  const searchParams = useSearchParams();
  const initialSourceType = searchParams.get('sourceType') ?? '';
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sourceType, setSourceType] = useState(initialSourceType);
  const [selected, setSelected] = useState<AccountingPendingPostingDto | null>(
    null,
  );
  const limit = 20;

  const { data: summary } = useAccountingPendingPostingsSummary(true);
  const { data: settings } = useAccountingSettings(true);
  const { hasPayroll } = useHasPayrollAddon(true);
  const { data: payrollSettings } = usePayrollSettings(hasPayroll);
  const { data, isLoading } = useAccountingPendingPostings(
    {
      page,
      limit,
      search: search.trim() || undefined,
      sourceType:
        sourceType === 'crm_invoice' ||
        sourceType === 'crm_payment' ||
        sourceType === 'project_expense' ||
        sourceType === 'project_income' ||
        sourceType === 'payroll_run' ||
        sourceType === 'lease_payment'
          ? sourceType
          : undefined,
    },
    true,
  );

  const postInvoice = usePostCrmInvoiceToLedger();
  const postPayment = usePostCrmPaymentToLedger();
  const postProjectExpense = usePostProjectExpenseToLedger();
  const postProjectIncome = usePostProjectIncomeToLedger();
  const postPayrollRun = usePostPayrollRunToLedger();
  const postLeasePayment = usePostLeasePaymentToLedger();
  const posting =
    postInvoice.isPending ||
    postPayment.isPending ||
    postProjectExpense.isPending ||
    postProjectIncome.isPending ||
    postPayrollRun.isPending ||
    postLeasePayment.isPending;

  const stats = useMemo(
    () => ({
      total: summary?.totalCount ?? 0,
      invoices: summary?.invoiceCount ?? 0,
      payments: summary?.paymentCount ?? 0,
      projectExpenses: summary?.projectExpenseCount ?? 0,
      projectIncomes: summary?.projectIncomeCount ?? 0,
      payrollRuns: summary?.payrollRunCount ?? 0,
      leasePayments: summary?.leasePaymentCount ?? 0,
    }),
    [summary],
  );

  async function handlePost(item: AccountingPendingPostingDto) {
    try {
      if (item.sourceType === 'crm_invoice') {
        await postInvoice.mutateAsync(item.id);
      } else if (item.sourceType === 'crm_payment') {
        await postPayment.mutateAsync(item.id);
      } else if (item.sourceType === 'project_expense') {
        await postProjectExpense.mutateAsync(item.id);
      } else if (item.sourceType === 'project_income') {
        await postProjectIncome.mutateAsync(item.id);
      } else if (item.sourceType === 'lease_payment') {
        await postLeasePayment.mutateAsync(item.id);
      } else {
        await postPayrollRun.mutateAsync(item.id);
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
      description="CRM, project, and payroll transactions ready to post to the general ledger"
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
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
          hint="CRM invoices"
          color="blue"
          icon={<FileText className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Payments"
          value={stats.payments}
          hint="CRM receipts"
          color="emerald"
          icon={<Wallet className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Project expenses"
          value={stats.projectExpenses}
          hint="Approved costs"
          color="rose"
          icon={<FolderKanban className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Project income"
          value={stats.projectIncomes}
          hint="Received revenue"
          color="violet"
          icon={<FolderKanban className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Payroll runs"
          value={stats.payrollRuns}
          hint="Paid, not posted"
          color="indigo"
          icon={<Calculator className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Lease payments"
          value={stats.leasePayments}
          hint="Rent & deposits"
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
              placeholder="Search reference, project, customer, or description…"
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
                <Th>Project / customer</Th>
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
                      <Badge tone={sourceBadgeTone(item.sourceType)}>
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
                    <Td>
                      {item.projectName ? (
                        <div>
                          <p className="font-medium">{item.projectName}</p>
                          {item.customerName ? (
                            <p className="text-xs text-slate-500">
                              {item.customerName}
                            </p>
                          ) : null}
                        </div>
                      ) : (
                        (item.customerName ?? '—')
                      )}
                    </Td>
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
                        ) : item.projectId ? (
                          <Link href={`/dashboard/projects/${item.projectId}`}>
                            <Button variant="ghost" size="sm">
                              Project
                            </Button>
                          </Link>
                        ) : item.sourceType === 'payroll_run' ? (
                          <Link href={`/dashboard/payroll/runs/${item.id}`}>
                            <Button variant="ghost" size="sm">
                              Payroll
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
        payrollSettings={payrollSettings ?? undefined}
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

export default function AccountingPendingPostingsRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <AccountingPendingPostingsPage />
    </Suspense>
  );
}
