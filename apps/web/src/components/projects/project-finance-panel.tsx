'use client';

import {
  useAccountingAccounts,
  useApproveProjectExpense,
  useCreateProjectExpense,
  useCreateProjectIncome,
  useHasAccountingAddon,
  useProjectExpenses,
  useProjectFinanceSummary,
  useProjectIncomes,
  useReceiveProjectIncome,
  useVoidProjectExpense,
  useVoidProjectIncome,
} from '@saas/hooks';
import type { ProjectDetailDto, ProjectExpenseDto, ProjectIncomeDto } from '@saas/types';
import { ApiError } from '@saas/api-client';
import {
  PROJECT_EXPENSE_PAYMENT_METHODS,
  getProjectCurrencySymbol,
  getProjectExpensePaymentMethodLabel,
  getProjectExpenseStatusLabel,
  getProjectIncomeStatusLabel,
} from '@saas/constants';
import {
  Badge,
  Button,
  Card,
  CardBody,
  ColorStatCard,
  CurrencyDisplay,
  DatePicker,
  EmptyRow,
  Input,
  Label,
  Pagination,
  SearchableSelect,
  Table,
  Td,
  Th,
  formatDisplayDate,
  showAlert,
} from '@saas/ui';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  BookOpen,
  Landmark,
  Plus,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

const STATUS_TONES: Record<string, 'gray' | 'blue' | 'green' | 'amber' | 'red'> =
  {
    draft: 'gray',
    approved: 'blue',
    received: 'green',
    void: 'red',
  };

function ExpenseForm({
  project,
  onCreated,
}: {
  project: ProjectDetailDto;
  onCreated: () => void;
}) {
  const createExpense = useCreateProjectExpense();
  const { hasAccounting } = useHasAccountingAddon();
  const { data: accounts } = useAccountingAccounts(false, hasAccounting);
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [paymentMethod, setPaymentMethod] = useState('accrual');
  const [expenseAccountId, setExpenseAccountId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const expenseAccountOptions = useMemo(
    () =>
      (accounts ?? [])
        .filter((account) => account.type === 'expense')
        .map((account) => ({
          value: account.id,
          label: `${account.code} · ${account.name}`,
        })),
    [accounts],
  );

  async function handleSubmit() {
    const parsedAmount = Number(amount);
    if (!description.trim() || !parsedAmount || parsedAmount <= 0) {
      setError('Description and a positive amount are required');
      return;
    }
    setError(null);
    try {
      await createExpense.mutateAsync({
        projectId: project.id,
        description: description.trim(),
        vendorName: vendorName.trim() || undefined,
        amount: parsedAmount,
        expenseDate,
        paymentMethod: paymentMethod as 'accrual' | 'cash',
        expenseAccountId: expenseAccountId || undefined,
        notes: notes.trim() || undefined,
      });
      setDescription('');
      setVendorName('');
      setAmount('');
      setNotes('');
      setOpen(false);
      onCreated();
      showAlert({ type: 'success', message: 'Expense recorded as draft.' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to record expense');
    }
  }

  if (!open) {
    return (
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        Record expense
      </Button>
    );
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <h4 className="font-semibold">New project expense</h4>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label>Description</Label>
            <Input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Materials, subcontractor, permits…"
            />
          </div>
          <div>
            <Label>Vendor / payee</Label>
            <Input
              value={vendorName}
              onChange={(event) => setVendorName(event.target.value)}
              placeholder="Optional"
            />
          </div>
          <div>
            <Label>Amount ({project.currency})</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
          <div>
            <Label>Expense date</Label>
            <DatePicker value={expenseDate} onChange={setExpenseDate} />
          </div>
          <div>
            <Label>Payment method</Label>
            <SearchableSelect
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={PROJECT_EXPENSE_PAYMENT_METHODS.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
            />
          </div>
          {hasAccounting && expenseAccountOptions.length ? (
            <div className="md:col-span-2">
              <Label>Expense GL account (optional)</Label>
              <SearchableSelect
                value={expenseAccountId}
                onChange={setExpenseAccountId}
                options={[
                  { value: '', label: 'Use default expense account' },
                  ...expenseAccountOptions,
                ]}
              />
            </div>
          ) : null}
          <div className="md:col-span-2">
            <Label>Notes</Label>
            <Input
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Optional internal notes"
            />
          </div>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="flex gap-2">
          <Button
            type="button"
            loading={createExpense.isPending}
            onClick={() => void handleSubmit()}
          >
            Save draft
          </Button>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

function IncomeForm({
  project,
  onCreated,
}: {
  project: ProjectDetailDto;
  onCreated: () => void;
}) {
  const createIncome = useCreateProjectIncome();
  const { hasAccounting } = useHasAccountingAddon();
  const { data: accounts } = useAccountingAccounts(false, hasAccounting);
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [payerName, setPayerName] = useState('');
  const [amount, setAmount] = useState('');
  const [incomeDate, setIncomeDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [revenueAccountId, setRevenueAccountId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const revenueAccountOptions = useMemo(
    () =>
      (accounts ?? [])
        .filter((account) => account.type === 'revenue')
        .map((account) => ({
          value: account.id,
          label: `${account.code} · ${account.name}`,
        })),
    [accounts],
  );

  async function handleSubmit() {
    const parsedAmount = Number(amount);
    if (!description.trim() || !parsedAmount || parsedAmount <= 0) {
      setError('Description and a positive amount are required');
      return;
    }
    setError(null);
    try {
      await createIncome.mutateAsync({
        projectId: project.id,
        description: description.trim(),
        payerName: payerName.trim() || undefined,
        amount: parsedAmount,
        incomeDate,
        revenueAccountId: revenueAccountId || undefined,
        notes: notes.trim() || undefined,
      });
      setDescription('');
      setPayerName('');
      setAmount('');
      setNotes('');
      setOpen(false);
      onCreated();
      showAlert({ type: 'success', message: 'Income recorded as draft.' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to record income');
    }
  }

  if (!open) {
    return (
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        Record income
      </Button>
    );
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <h4 className="font-semibold">New project income</h4>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label>Description</Label>
            <Input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Milestone payment, grant, owner contribution…"
            />
          </div>
          <div>
            <Label>Payer / source</Label>
            <Input
              value={payerName}
              onChange={(event) => setPayerName(event.target.value)}
              placeholder="Optional"
            />
          </div>
          <div>
            <Label>Amount ({project.currency})</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
          <div>
            <Label>Income date</Label>
            <DatePicker value={incomeDate} onChange={setIncomeDate} />
          </div>
          {hasAccounting && revenueAccountOptions.length ? (
            <div className="md:col-span-2">
              <Label>Revenue GL account (optional)</Label>
              <SearchableSelect
                value={revenueAccountId}
                onChange={setRevenueAccountId}
                options={[
                  { value: '', label: 'Use default revenue account' },
                  ...revenueAccountOptions,
                ]}
              />
            </div>
          ) : null}
          <div className="md:col-span-2">
            <Label>Notes</Label>
            <Input
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Optional internal notes"
            />
          </div>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="flex gap-2">
          <Button
            type="button"
            loading={createIncome.isPending}
            onClick={() => void handleSubmit()}
          >
            Save draft
          </Button>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

function ExpenseRow({
  row,
  currency,
  onUpdated,
}: {
  row: ProjectExpenseDto;
  currency: string;
  onUpdated: () => void;
}) {
  const approve = useApproveProjectExpense();
  const voidExpense = useVoidProjectExpense();

  async function handleApprove() {
    try {
      await approve.mutateAsync(row.id);
      onUpdated();
      showAlert({
        type: 'success',
        message: 'Expense approved. It will appear in accounting pending postings.',
      });
    } catch (err) {
      showAlert({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Approval failed',
      });
    }
  }

  async function handleVoid() {
    try {
      await voidExpense.mutateAsync(row.id);
      onUpdated();
      showAlert({ type: 'success', message: 'Expense voided.' });
    } catch (err) {
      showAlert({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Could not void expense',
      });
    }
  }

  return (
    <tr>
      <Td>
        <div>
          <p className="font-medium">{row.reference}</p>
          <p className="text-xs text-slate-500">{row.description}</p>
        </div>
      </Td>
      <Td>{row.vendorName ?? '—'}</Td>
      <Td>
        <CurrencyDisplay amount={row.amount} currency={currency} />
      </Td>
      <Td>{formatDisplayDate(row.expenseDate)}</Td>
      <Td>{getProjectExpensePaymentMethodLabel(row.paymentMethod)}</Td>
      <Td>
        <Badge tone={STATUS_TONES[row.status] ?? 'gray'}>
          {getProjectExpenseStatusLabel(row.status)}
        </Badge>
      </Td>
      <Td>
        {row.journalPosted ? (
          <Badge tone="green">
            Posted {row.journalEntryNumber ? `· ${row.journalEntryNumber}` : ''}
          </Badge>
        ) : row.status === 'approved' ? (
          <Badge tone="amber">Pending ledger</Badge>
        ) : (
          '—'
        )}
      </Td>
      <Td>
        <div className="flex flex-wrap gap-1">
          {row.status === 'draft' ? (
            <Button
              size="sm"
              loading={approve.isPending}
              onClick={() => void handleApprove()}
            >
              Approve
            </Button>
          ) : null}
          {row.status !== 'void' && !row.journalPosted ? (
            <Button
              size="sm"
              variant="ghost"
              loading={voidExpense.isPending}
              onClick={() => void handleVoid()}
            >
              Void
            </Button>
          ) : null}
        </div>
      </Td>
    </tr>
  );
}

function IncomeRow({
  row,
  currency,
  onUpdated,
}: {
  row: ProjectIncomeDto;
  currency: string;
  onUpdated: () => void;
}) {
  const receive = useReceiveProjectIncome();
  const voidIncome = useVoidProjectIncome();

  async function handleReceive() {
    try {
      await receive.mutateAsync(row.id);
      onUpdated();
      showAlert({
        type: 'success',
        message: 'Income marked received. It will appear in accounting pending postings.',
      });
    } catch (err) {
      showAlert({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Could not mark received',
      });
    }
  }

  async function handleVoid() {
    try {
      await voidIncome.mutateAsync(row.id);
      onUpdated();
      showAlert({ type: 'success', message: 'Income voided.' });
    } catch (err) {
      showAlert({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Could not void income',
      });
    }
  }

  return (
    <tr>
      <Td>
        <div>
          <p className="font-medium">{row.reference}</p>
          <p className="text-xs text-slate-500">{row.description}</p>
        </div>
      </Td>
      <Td>{row.payerName ?? '—'}</Td>
      <Td>
        <CurrencyDisplay amount={row.amount} currency={currency} />
      </Td>
      <Td>{formatDisplayDate(row.incomeDate)}</Td>
      <Td>
        <Badge tone={STATUS_TONES[row.status] ?? 'gray'}>
          {getProjectIncomeStatusLabel(row.status)}
        </Badge>
      </Td>
      <Td>
        {row.journalPosted ? (
          <Badge tone="green">
            Posted {row.journalEntryNumber ? `· ${row.journalEntryNumber}` : ''}
          </Badge>
        ) : row.status === 'received' ? (
          <Badge tone="amber">Pending ledger</Badge>
        ) : (
          '—'
        )}
      </Td>
      <Td>
        <div className="flex flex-wrap gap-1">
          {row.status === 'draft' ? (
            <Button
              size="sm"
              loading={receive.isPending}
              onClick={() => void handleReceive()}
            >
              Mark received
            </Button>
          ) : null}
          {row.status !== 'void' && !row.journalPosted ? (
            <Button
              size="sm"
              variant="ghost"
              loading={voidIncome.isPending}
              onClick={() => void handleVoid()}
            >
              Void
            </Button>
          ) : null}
        </div>
      </Td>
    </tr>
  );
}

export function ProjectFinancePanel({ project }: { project: ProjectDetailDto }) {
  const { hasAccounting } = useHasAccountingAddon();
  const [expensePage, setExpensePage] = useState(1);
  const [incomePage, setIncomePage] = useState(1);
  const { data: summary, refetch: refetchSummary } = useProjectFinanceSummary(
    project.id,
    true,
  );
  const { data: expenses, refetch: refetchExpenses } = useProjectExpenses(
    project.id,
    { page: expensePage, limit: 20 },
    true,
  );
  const { data: incomes, refetch: refetchIncomes } = useProjectIncomes(
    project.id,
    { page: incomePage, limit: 20 },
    true,
  );

  function refresh() {
    void refetchSummary();
    void refetchExpenses();
    void refetchIncomes();
  }

  const netTone =
    Number(summary?.netPosition ?? 0) >= 0 ? 'emerald' : 'rose';
  const currencySymbol = getProjectCurrencySymbol(project.currency);

  function formatMoney(amount: string | number | null | undefined) {
    if (amount == null || amount === '') return '—';
    const numeric = Number(amount);
    if (Number.isNaN(numeric)) return String(amount);
    return `${currencySymbol}${numeric.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  return (
    <div className="space-y-6">
      {hasAccounting && (summary?.pendingLedgerCount ?? 0) > 0 ? (
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20">
          <CardBody className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-amber-100 p-2 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {summary?.pendingLedgerCount} transaction
                  {(summary?.pendingLedgerCount ?? 0) === 1 ? '' : 's'} awaiting
                  ledger posting
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Approved expenses and received income can be posted from
                  accounting pending postings.
                </p>
              </div>
            </div>
            <Link href="/dashboard/accounting/postings">
              <Button variant="outline">
                <Landmark className="mr-2 h-4 w-4" />
                Pending postings
              </Button>
            </Link>
          </CardBody>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Total expenses"
          value={formatMoney(summary?.totalExpenses)}
          hint={`${summary?.approvedExpenseCount ?? 0} approved`}
          color="rose"
          icon={<ArrowDownCircle className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Total income"
          value={formatMoney(summary?.totalIncome)}
          hint={`${summary?.receivedIncomeCount ?? 0} received`}
          color="emerald"
          icon={<ArrowUpCircle className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Net position"
          value={formatMoney(summary?.netPosition)}
          hint="Income minus expenses"
          color={netTone}
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Actual cost"
          value={formatMoney(summary?.actualCost)}
          hint="Updated when expenses are approved"
          color="blue"
          icon={<Landmark className="h-5 w-5" />}
        />
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">Expenses</h3>
          <ExpenseForm project={project} onCreated={refresh} />
        </div>
        <Card>
          <CardBody className="p-0">
            <Table>
              <thead>
                <tr>
                  <Th>Reference</Th>
                  <Th>Vendor</Th>
                  <Th>Amount</Th>
                  <Th>Date</Th>
                  <Th>Method</Th>
                  <Th>Status</Th>
                  <Th>Ledger</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {(expenses?.data.length ?? 0) === 0 ? (
                  <EmptyRow colSpan={8} message="No expenses recorded yet." />
                ) : (
                  expenses?.data.map((row) => (
                    <ExpenseRow
                      key={row.id}
                      row={row}
                      currency={project.currency}
                      onUpdated={refresh}
                    />
                  ))
                )}
              </tbody>
            </Table>
            <Pagination
              page={expenses?.meta.page ?? expensePage}
              totalPages={expenses?.meta.totalPages ?? 1}
              total={expenses?.meta.total}
              pageSize={20}
              onPageChange={setExpensePage}
            />
          </CardBody>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">Income</h3>
          <IncomeForm project={project} onCreated={refresh} />
        </div>
        <Card>
          <CardBody className="p-0">
            <Table>
              <thead>
                <tr>
                  <Th>Reference</Th>
                  <Th>Payer</Th>
                  <Th>Amount</Th>
                  <Th>Date</Th>
                  <Th>Status</Th>
                  <Th>Ledger</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {(incomes?.data.length ?? 0) === 0 ? (
                  <EmptyRow colSpan={7} message="No income recorded yet." />
                ) : (
                  incomes?.data.map((row) => (
                    <IncomeRow
                      key={row.id}
                      row={row}
                      currency={project.currency}
                      onUpdated={refresh}
                    />
                  ))
                )}
              </tbody>
            </Table>
            <Pagination
              page={incomes?.meta.page ?? incomePage}
              totalPages={incomes?.meta.totalPages ?? 1}
              total={incomes?.meta.total}
              pageSize={20}
              onPageChange={setIncomePage}
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
