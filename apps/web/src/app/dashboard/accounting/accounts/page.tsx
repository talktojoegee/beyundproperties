'use client';

import {
  useAccountingAccounts,
  useCreateAccountingAccount,
  useUpdateAccountingAccount,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  Dialog,
  EmptyRow,
  Input,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Textarea,
  Th,
  showAlert,
} from '@saas/ui';
import { AccountingAccountDto } from '@saas/types';
import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AccountingAddonGate } from '../../../../components/accounting/accounting-addon-gate';

const TYPE_OPTIONS = [
  { value: 'asset', label: 'Asset' },
  { value: 'liability', label: 'Liability' },
  { value: 'equity', label: 'Equity' },
  { value: 'revenue', label: 'Revenue' },
  { value: 'expense', label: 'Expense' },
];

const TYPE_TONES: Record<
  string,
  'blue' | 'amber' | 'violet' | 'green' | 'red'
> = {
  asset: 'blue',
  liability: 'amber',
  equity: 'violet',
  revenue: 'green',
  expense: 'red',
};

function AccountFormModal({
  open,
  onClose,
  account,
}: {
  open: boolean;
  onClose: () => void;
  account?: AccountingAccountDto | null;
}) {
  const createAccount = useCreateAccountingAccount();
  const updateAccount = useUpdateAccountingAccount();
  const [code, setCode] = useState(account?.code ?? '');
  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState(account?.type ?? 'expense');
  const [description, setDescription] = useState(account?.description ?? '');
  const [isActive, setIsActive] = useState(account?.isActive ?? true);
  const isEdit = Boolean(account);

  async function handleSubmit() {
    try {
      if (isEdit && account) {
        await updateAccount.mutateAsync({
          id: account.id,
          code,
          name,
          type,
          description: description || undefined,
          isActive,
        });
        showAlert({
          type: 'success',
          title: 'Account updated',
          message: 'Your changes have been saved.',
        });
      } else {
        await createAccount.mutateAsync({
          code,
          name,
          type,
          description: description || undefined,
        });
        showAlert({
          type: 'success',
          title: 'Account created',
          message: 'The new account is ready to use.',
        });
      }
      onClose();
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Could not save account',
        message:
          error instanceof Error ? error.message : 'Unable to save account',
      });
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit account' : 'New account'}
      description="Accounts are used across journal entries and financial reports."
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Code</label>
            <Input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              disabled={account?.isSystem}
              placeholder="e.g. 6100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Type</label>
            <SearchableSelect
              value={type}
              onChange={setType}
              options={TYPE_OPTIONS}
              disabled={account?.isSystem}
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Name</label>
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Account name"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Description
          </label>
          <Textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
          />
        </div>
        {isEdit ? (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              disabled={account?.isSystem}
            />
            Active account
          </label>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => void handleSubmit()}
            disabled={createAccount.isPending || updateAccount.isPending}
          >
            {isEdit ? 'Save changes' : 'Create account'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export default function AccountingAccountsPage() {
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AccountingAccountDto | null>(null);

  const { data: accounts = [], isLoading } = useAccountingAccounts(
    showInactive,
    true,
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return accounts;
    return accounts.filter(
      (account) =>
        account.code.toLowerCase().includes(term) ||
        account.name.toLowerCase().includes(term),
    );
  }, [accounts, search]);

  return (
    <AccountingAddonGate
      title="Chart of accounts"
      description="General ledger accounts used for journal entries and reporting"
      action={
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New account
        </Button>
      }
    >
      <Card className="mb-6">
        <CardBody className="grid gap-4 md:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search code or name…"
              className="pl-9"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(event) => setShowInactive(event.target.checked)}
            />
            Show inactive accounts
          </label>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Code</Th>
                <Th>Name</Th>
                <Th>Type</Th>
                <Th>Balance</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading accounts…" />
              ) : filtered.length === 0 ? (
                <EmptyRow colSpan={7} message="No accounts found." />
              ) : (
                filtered.map((account, index) => (
                  <tr key={account.id}>
                    <SerialTd index={index} />
                    <Td className="font-mono text-sm">{account.code}</Td>
                    <Td>
                      <div>
                        <p className="font-medium">{account.name}</p>
                        {account.description ? (
                          <p className="text-xs text-slate-500">
                            {account.description}
                          </p>
                        ) : null}
                      </div>
                    </Td>
                    <Td>
                      <Badge tone={TYPE_TONES[account.type] ?? 'gray'}>
                        {account.type}
                      </Badge>
                    </Td>
                    <Td>
                      <CurrencyDisplay amount={account.balance ?? '0.00'} />
                    </Td>
                    <Td>
                      {account.isActive === false ? (
                        <Badge tone="gray">Inactive</Badge>
                      ) : account.isSystem ? (
                        <Badge tone="blue">System</Badge>
                      ) : (
                        <Badge tone="green">Active</Badge>
                      )}
                    </Td>
                    <Td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditing(account);
                          setModalOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <AccountFormModal
        key={`${editing?.id ?? 'new'}-${modalOpen}`}
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        account={editing}
      />
    </AccountingAddonGate>
  );
}
