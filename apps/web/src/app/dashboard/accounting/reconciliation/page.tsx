'use client';

import {
  useAccountingAccounts,
  useAccountingBankAccounts,
  useAccountingBankTransactions,
  useAccountingUnreconciledLines,
  useCreateAccountingBankAccount,
  useCreateAccountingBankTransaction,
  useMatchBankTransaction,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  DatePicker,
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
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AccountingAddonGate } from '../../../../components/accounting/accounting-addon-gate';

export default function AccountingReconciliationPage() {
  const { data: bankAccounts = [], isLoading: banksLoading } =
    useAccountingBankAccounts(true);
  const { data: glAccounts = [] } = useAccountingAccounts(false, true);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [txPage, setTxPage] = useState(1);
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [bankGlAccountId, setBankGlAccountId] = useState('');
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));
  const [matchTxId, setMatchTxId] = useState<string | null>(null);

  const activeBankId = selectedBankId || bankAccounts[0]?.id || '';
  const selectedBank = bankAccounts.find((bank) => bank.id === activeBankId);

  const { data: transactions, isLoading: txLoading } =
    useAccountingBankTransactions(
      {
        bankAccountId: activeBankId,
        page: txPage,
        limit: 20,
        status: 'unmatched',
      },
      Boolean(activeBankId),
    );
  const { data: unreconciledLines = [] } = useAccountingUnreconciledLines(
    activeBankId,
    Boolean(activeBankId),
  );

  const createBank = useCreateAccountingBankAccount();
  const createTx = useCreateAccountingBankTransaction();
  const matchTx = useMatchBankTransaction();

  const assetAccounts = useMemo(
    () =>
      glAccounts
        .filter((account) => account.type === 'asset')
        .map((account) => ({
          value: account.id,
          label: `${account.code} — ${account.name}`,
        })),
    [glAccounts],
  );

  const bankOptions = useMemo(
    () =>
      bankAccounts.map((bank) => ({
        value: bank.id,
        label: bank.name,
      })),
    [bankAccounts],
  );

  const lineOptions = useMemo(
    () =>
      unreconciledLines.map((line) => ({
        value: line.id,
        label: `${line.entryNumber} — ${formatDisplayDate(line.entryDate)} — ${line.description ?? 'No description'} (${line.amount})`,
      })),
    [unreconciledLines],
  );

  async function handleCreateBank(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const created = await createBank.mutateAsync({
        glAccountId: String(form.get('glAccountId')),
        name: String(form.get('name')),
        accountNumber: String(form.get('accountNumber') || '') || undefined,
        openingBalance: Number(form.get('openingBalance') || 0),
      });
      setSelectedBankId(created.id);
      setBankModalOpen(false);
      showAlert({ type: 'success', message: 'Bank account created.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to create bank account',
      });
    }
  }

  async function handleCreateTransaction(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await createTx.mutateAsync({
        bankAccountId: activeBankId,
        transactionDate: String(form.get('transactionDate')),
        description: String(form.get('description')),
        reference: String(form.get('reference') || '') || undefined,
        type: String(form.get('type')) as 'deposit' | 'withdrawal',
        amount: Number(form.get('amount')),
      });
      setTxModalOpen(false);
      showAlert({ type: 'success', message: 'Bank transaction recorded.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to record transaction',
      });
    }
  }

  async function handleMatch(lineId: string) {
    if (!matchTxId) return;
    try {
      await matchTx.mutateAsync({
        transactionId: matchTxId,
        journalEntryLineId: lineId,
      });
      setMatchTxId(null);
      showAlert({ type: 'success', message: 'Transaction matched.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to match transaction',
      });
    }
  }

  return (
    <AccountingAddonGate
      title="Bank reconciliation"
      description="Match bank statement activity to posted ledger lines"
      action={
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setBankModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Bank account
          </Button>
          <Button
            size="sm"
            disabled={!activeBankId}
            onClick={() => setTxModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Transaction
          </Button>
        </div>
      }
    >
      {banksLoading ? (
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Loading bank accounts…</p>
          </CardBody>
        </Card>
      ) : bankAccounts.length === 0 ? (
        <Card>
          <CardBody>
            <p className="text-sm text-slate-600">
              Create a bank account linked to a cash GL account to start
              reconciling.
            </p>
          </CardBody>
        </Card>
      ) : (
        <>
          <Card className="mb-6">
            <CardBody className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <div className="xl:col-span-2">
                <label className="mb-1.5 block text-sm font-medium">
                  Bank account
                </label>
                <SearchableSelect
                  value={activeBankId}
                  onChange={(value) => {
                    setSelectedBankId(value);
                    setTxPage(1);
                  }}
                  options={bankOptions}
                />
              </div>
              {selectedBank ? (
                <>
                  <div>
                    <p className="text-xs uppercase text-slate-500">
                      Bank balance
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      <CurrencyDisplay amount={selectedBank.bankBalance} />
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-slate-500">
                      Book balance
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      <CurrencyDisplay amount={selectedBank.bookBalance} />
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-slate-500">
                      Difference
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      <CurrencyDisplay amount={selectedBank.difference} />
                    </p>
                  </div>
                </>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardBody className="p-0">
              <div className="border-b px-4 py-3">
                <h2 className="font-semibold">Unmatched bank transactions</h2>
              </div>
              <Table>
                <thead>
                  <tr>
                    <SerialTh />
                    <Th>Date</Th>
                    <Th>Description</Th>
                    <Th>Type</Th>
                    <Th>Amount</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {txLoading ? (
                    <EmptyRow colSpan={6} message="Loading transactions…" />
                  ) : !transactions?.data.length ? (
                    <EmptyRow
                      colSpan={6}
                      message="No unmatched transactions."
                    />
                  ) : (
                    transactions.data.map((tx, index) => (
                      <tr key={tx.id}>
                        <SerialTd index={index} />
                        <Td>{formatDisplayDate(tx.transactionDate)}</Td>
                        <Td>{tx.description}</Td>
                        <Td>
                          <Badge
                            tone={tx.type === 'deposit' ? 'green' : 'amber'}
                          >
                            {tx.type}
                          </Badge>
                        </Td>
                        <Td>
                          <CurrencyDisplay amount={tx.amount} />
                        </Td>
                        <Td>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setMatchTxId(tx.id)}
                          >
                            Match
                          </Button>
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
              {transactions?.meta ? (
                <div className="border-t p-4">
                  <Pagination
                    page={transactions.meta.page}
                    totalPages={transactions.meta.totalPages}
                    onPageChange={setTxPage}
                  />
                </div>
              ) : null}
            </CardBody>
          </Card>
        </>
      )}

      <Dialog
        open={bankModalOpen}
        onClose={() => setBankModalOpen(false)}
        title="New bank account"
        description="Link a bank account to a cash/asset GL account."
      >
        <form
          className="space-y-4"
          onSubmit={(event) => void handleCreateBank(event)}
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              GL account
            </label>
            <SearchableSelect
              value={bankGlAccountId}
              onChange={setBankGlAccountId}
              options={assetAccounts}
              placeholder="Select asset account"
            />
            <input type="hidden" name="glAccountId" value={bankGlAccountId} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Name</label>
            <Input name="name" required placeholder="Operating account" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Account number
            </label>
            <Input name="accountNumber" placeholder="Optional" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Opening balance
            </label>
            <Input
              name="openingBalance"
              type="number"
              step="0.01"
              defaultValue="0"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setBankModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createBank.isPending}>
              Create
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title="Record bank transaction"
      >
        <form
          className="space-y-4"
          onSubmit={(event) => void handleCreateTransaction(event)}
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium">Date</label>
            <DatePicker value={txDate} onChange={setTxDate} />
            <input type="hidden" name="transactionDate" value={txDate} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Description
            </label>
            <Input name="description" required />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Reference
            </label>
            <Input name="reference" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Type</label>
            <select
              name="type"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              defaultValue="deposit"
            >
              <option value="deposit">Deposit</option>
              <option value="withdrawal">Withdrawal</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Amount</label>
            <Input
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTxModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createTx.isPending}>
              Save
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(matchTxId)}
        onClose={() => setMatchTxId(null)}
        title="Match to ledger line"
        description="Select an unreconciled journal line for this bank transaction."
      >
        <div className="space-y-4">
          {lineOptions.length === 0 ? (
            <p className="text-sm text-slate-500">
              No unreconciled lines on the linked GL account.
            </p>
          ) : (
            <SearchableSelect
              value=""
              onChange={(lineId) => void handleMatch(lineId)}
              options={lineOptions}
              placeholder="Select journal line"
            />
          )}
        </div>
      </Dialog>
    </AccountingAddonGate>
  );
}
