'use client';

import { ApiError } from '@saas/api-client';
import {
  ContentCreatorSocialAccountDto,
  ContentCreatorSocialAccountGroupDto,
  useContentCreatorSocialAccountGroups,
  useContentCreatorSocialAccounts,
  useCreateContentCreatorSocialAccountGroup,
  usePermissions,
  useSetContentCreatorSocialAccountGroupMembers,
} from '@saas/hooks';
import { Badge, Button, Card, CardBody, Dialog, Input, cn } from '@saas/ui';
import {
  Check,
  FolderKanban,
  Loader2,
  Plus,
  Rocket,
  Search,
  Settings2,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { isCreatorPlatform, SocialPlatformIcon } from './social-platform-ui';

const MANAGE_ACCOUNTS_PERMISSION = 'content-creator:manage_accounts';

const GROUP_COLORS = [
  '#6366f1',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#0ea5e9',
  '#8b5cf6',
] as const;

function AccountPicker({
  accounts,
  selectedAccountIds,
  onChange,
  emptyMessage = 'Connect at least one account before adding it to a group.',
}: {
  accounts: ContentCreatorSocialAccountDto[];
  selectedAccountIds: string[];
  onChange: (accountIds: string[]) => void;
  emptyMessage?: string;
}) {
  const [search, setSearch] = useState('');

  const filteredAccounts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return accounts;

    return accounts.filter((account) => {
      const label = [account.displayName, account.username, account.platform]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return label.includes(query);
    });
  }, [accounts, search]);

  function toggleAccount(accountId: string) {
    onChange(
      selectedAccountIds.includes(accountId)
        ? selectedAccountIds.filter((id) => id !== accountId)
        : [...selectedAccountIds, accountId],
    );
  }

  if (accounts.length === 0) {
    return <p className="text-sm text-slate-500">{emptyMessage}</p>;
  }

  return (
    <div className="space-y-3">
      {accounts.length > 3 ? (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search accounts…"
            className="pl-9"
          />
        </div>
      ) : null}

      <p className="text-xs text-slate-500">
        Select accounts to include in this group. You can change membership any
        time.
      </p>

      <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
        {filteredAccounts.map((account) => {
          if (!isCreatorPlatform(account.platform)) return null;

          const selected = selectedAccountIds.includes(account.id);

          return (
            <button
              key={account.id}
              type="button"
              onClick={() => toggleAccount(account.id)}
              className={cn(
                'flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition',
                selected
                  ? 'border-brand-300 bg-brand-50 ring-1 ring-brand-200 dark:border-brand-800 dark:bg-brand-950/30 dark:ring-brand-900/50'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800',
              )}
            >
              <SocialPlatformIcon
                platform={account.platform}
                className="h-9 w-9 text-xs"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                  {account.displayName ?? account.username ?? 'Account'}
                </p>
                {account.username ? (
                  <p className="truncate text-xs text-slate-500">
                    @{account.username}
                  </p>
                ) : null}
              </div>
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition',
                  selected
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900',
                )}
              >
                {selected ? <Check className="h-3 w-3" /> : null}
              </span>
            </button>
          );
        })}
      </div>

      {filteredAccounts.length === 0 ? (
        <p className="text-sm text-slate-500">No accounts match your search.</p>
      ) : null}

      <p className="text-xs font-medium text-slate-500">
        {selectedAccountIds.length} account
        {selectedAccountIds.length === 1 ? '' : 's'} selected
      </p>
    </div>
  );
}

function ManageGroupMembersDialog({
  group,
  accounts,
  open,
  onClose,
}: {
  group: ContentCreatorSocialAccountGroupDto;
  accounts: ContentCreatorSocialAccountDto[];
  open: boolean;
  onClose: () => void;
}) {
  const setMembers = useSetContentCreatorSocialAccountGroupMembers();
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedAccountIds(group.accounts.map((account) => account.id));
      setError(null);
    }
  }, [open, group]);

  const connectedAccounts = useMemo(
    () => accounts.filter((account) => account.status === 'connected'),
    [accounts],
  );

  async function handleSave() {
    setError(null);
    try {
      await setMembers.mutateAsync({
        groupId: group.id,
        accountIds: selectedAccountIds,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to update group members. Please try again.',
      );
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Manage accounts · ${group.name}`}
      description="Add or remove connected profiles from this group."
      size="lg"
    >
      <div className="space-y-5">
        <AccountPicker
          accounts={connectedAccounts}
          selectedAccountIds={selectedAccountIds}
          onChange={setSelectedAccountIds}
        />

        {error ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={setMembers.isPending}
            onClick={() => void handleSave()}
          >
            {setMembers.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Check className="mr-2 h-4 w-4" />
            )}
            Save changes
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function GroupCard({
  group,
  canManageAccounts,
  connectedAccounts,
  onManage,
}: {
  group: ContentCreatorSocialAccountGroupDto;
  canManageAccounts: boolean;
  connectedAccounts: ContentCreatorSocialAccountDto[];
  onManage: () => void;
}) {
  const setMembers = useSetContentCreatorSocialAccountGroupMembers();
  const [removingId, setRemovingId] = useState<string | null>(null);

  const connectedIds = useMemo(
    () => new Set(connectedAccounts.map((account) => account.id)),
    [connectedAccounts],
  );
  const connectedMemberCount = group.accounts.filter((account) =>
    connectedIds.has(account.id),
  ).length;

  async function removeAccount(accountId: string) {
    setRemovingId(accountId);
    try {
      await setMembers.mutateAsync({
        groupId: group.id,
        accountIds: group.accounts
          .map((account) => account.id)
          .filter((id) => id !== accountId),
      });
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ backgroundColor: group.color ?? GROUP_COLORS[0] }}
            >
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {group.name}
              </h3>
              {group.description ? (
                <p className="text-sm text-slate-500">{group.description}</p>
              ) : null}
            </div>
          </div>
          <Badge tone="gray">
            {group.accounts.length}{' '}
            {group.accounts.length === 1 ? 'account' : 'accounts'}
          </Badge>
        </div>

        {group.accounts.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {group.accounts.map((account) => {
              if (!isCreatorPlatform(account.platform)) return null;

              return (
                <span
                  key={account.id}
                  className="inline-flex items-center gap-2 rounded-full bg-slate-100 py-1 pl-1 pr-2 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <SocialPlatformIcon
                    platform={account.platform}
                    className="h-6 w-6 text-[10px]"
                  />
                  <span className="max-w-[140px] truncate">
                    {account.displayName ?? account.username ?? 'Account'}
                  </span>
                  {canManageAccounts ? (
                    <button
                      type="button"
                      aria-label={`Remove ${account.displayName ?? account.username ?? 'account'}`}
                      disabled={
                        removingId === account.id || setMembers.isPending
                      }
                      onClick={() => void removeAccount(account.id)}
                      className="rounded-full p-0.5 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                    >
                      {removingId === account.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <X className="h-3 w-3" />
                      )}
                    </button>
                  ) : null}
                </span>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center dark:border-slate-700">
            <p className="text-sm text-slate-500">
              No accounts in this group yet.
            </p>
            {canManageAccounts && connectedAccounts.length > 0 ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={onManage}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add accounts
              </Button>
            ) : null}
          </div>
        )}

        {canManageAccounts || connectedMemberCount > 0 ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            {connectedMemberCount > 0 ? (
              <Button asChild type="button" size="sm" variant="default">
                <Link
                  href={`/dashboard/content-creator/create?groupId=${group.id}`}
                >
                  <Rocket className="mr-2 h-4 w-4" />
                  Use for publishing
                </Link>
              </Button>
            ) : null}
            {canManageAccounts ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onManage}
              >
                <Settings2 className="mr-2 h-4 w-4" />
                Manage accounts
              </Button>
            ) : null}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

export function SocialAccountGroupsPanel() {
  const { data: groups, isLoading: groupsLoading } =
    useContentCreatorSocialAccountGroups();
  const { data: accounts, isLoading: accountsLoading } =
    useContentCreatorSocialAccounts();
  const { data: permissions } = usePermissions();
  const createGroup = useCreateContentCreatorSocialAccountGroup();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<string>(GROUP_COLORS[0]);
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>([]);
  const [manageGroup, setManageGroup] =
    useState<ContentCreatorSocialAccountGroupDto | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const canManageAccounts =
    permissions?.permissions.includes(MANAGE_ACCOUNTS_PERMISSION) ?? false;

  const connectedAccounts = useMemo(
    () => accounts?.filter((account) => account.status === 'connected') ?? [],
    [accounts],
  );

  const loading = groupsLoading || accountsLoading;

  async function handleCreate() {
    if (!name.trim()) return;

    setCreateError(null);
    try {
      await createGroup.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        color,
        accountIds: selectedAccountIds.length ? selectedAccountIds : undefined,
      });

      setName('');
      setDescription('');
      setSelectedAccountIds([]);
    } catch (error) {
      setCreateError(
        error instanceof ApiError
          ? error.message
          : 'Unable to create group. Please try again.',
      );
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-sky-200/70 bg-gradient-to-br from-sky-50/80 via-white to-indigo-50/40 dark:border-sky-900/40 dark:from-sky-950/20 dark:via-slate-950 dark:to-indigo-950/20">
        <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              How account groups work
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Groups bundle connected profiles so you can target the right
              accounts in one click when creating or publishing content. Select
              a group on the Create page, or use{' '}
              <span className="font-medium">Use for publishing</span> below to
              open Create with that group pre-selected.
            </p>
          </div>
          <Button asChild variant="outline" className="shrink-0">
            <Link href="/dashboard/content-creator/create">
              <Rocket className="mr-2 h-4 w-4" />
              Go to Create
            </Link>
          </Button>
        </CardBody>
      </Card>

      <Card className="border-brand-100 bg-gradient-to-br from-brand-50/60 via-white to-slate-50 dark:border-brand-900/40 dark:from-brand-950/20 dark:via-slate-950 dark:to-slate-950">
        <CardBody className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Organize accounts into groups
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Group profiles by brand, client, or campaign so your team can
              publish to the right accounts faster.
            </p>
          </div>

          {canManageAccounts ? (
            <div className="space-y-4 rounded-2xl border border-white/70 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="grid gap-3 md:grid-cols-2">
                <Input
                  placeholder="Group name (e.g. Main brand)"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
                <Input
                  placeholder="Description (optional)"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Color
                </p>
                <div className="flex flex-wrap gap-2">
                  {GROUP_COLORS.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      aria-label={`Select color ${swatch}`}
                      className={cn(
                        'h-8 w-8 rounded-full ring-2 ring-offset-2 transition dark:ring-offset-slate-950',
                        color === swatch
                          ? 'ring-slate-400'
                          : 'ring-transparent',
                      )}
                      style={{ backgroundColor: swatch }}
                      onClick={() => setColor(swatch)}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Add accounts (optional)
                </p>
                <AccountPicker
                  accounts={connectedAccounts}
                  selectedAccountIds={selectedAccountIds}
                  onChange={setSelectedAccountIds}
                />
              </div>

              {createError ? (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
                  {createError}
                </p>
              ) : null}

              <Button
                type="button"
                disabled={createGroup.isPending || !name.trim()}
                onClick={() => void handleCreate()}
              >
                {createGroup.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                Create group
              </Button>
            </div>
          ) : (
            <p className="text-sm text-amber-800 dark:text-amber-200">
              You can view groups, but only users with social account management
              permission can create or edit them.
            </p>
          )}
        </CardBody>
      </Card>

      {(groups?.length ?? 0) === 0 ? (
        <Card>
          <CardBody className="py-14 text-center">
            <FolderKanban className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
              No groups yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Create your first group to bundle accounts for campaigns and
              publishing workflows.
            </p>
            {!canManageAccounts ? (
              <Button asChild className="mt-6" variant="outline">
                <Link href="/dashboard/content-creator/social-accounts/connect">
                  Connect accounts first
                </Link>
              </Button>
            ) : null}
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {groups?.map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              canManageAccounts={canManageAccounts}
              connectedAccounts={connectedAccounts}
              onManage={() => setManageGroup(group)}
            />
          ))}
        </div>
      )}

      {manageGroup ? (
        <ManageGroupMembersDialog
          group={
            groups?.find((item) => item.id === manageGroup.id) ?? manageGroup
          }
          accounts={accounts ?? []}
          open={Boolean(manageGroup)}
          onClose={() => setManageGroup(null)}
        />
      ) : null}
    </div>
  );
}
