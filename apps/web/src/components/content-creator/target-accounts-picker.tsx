'use client';

import {
  ContentCreatorSocialAccountDto,
  ContentCreatorSocialAccountGroupDto,
  useContentCreatorSocialAccountGroups,
} from '@saas/hooks';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { Button, cn } from '@saas/ui';
import { Check, FolderKanban, Settings2, Users } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { isCreatorPlatform, SocialPlatformIcon } from './social-platform-ui';

function groupSelectionState(
  group: ContentCreatorSocialAccountGroupDto,
  selectedAccountIds: string[],
  connectedIds: Set<string>,
): 'all' | 'partial' | 'none' {
  const memberIds = group.accounts
    .map((account) => account.id)
    .filter((id) => connectedIds.has(id));

  if (memberIds.length === 0) return 'none';

  const selectedCount = memberIds.filter((id) =>
    selectedAccountIds.includes(id),
  ).length;

  if (selectedCount === 0) return 'none';
  if (selectedCount === memberIds.length) return 'all';
  return 'partial';
}

export function TargetAccountsPicker({
  accounts,
  selectedAccountIds,
  onChange,
  className,
}: {
  accounts: ContentCreatorSocialAccountDto[];
  selectedAccountIds: string[];
  onChange: (accountIds: string[]) => void;
  className?: string;
}) {
  const { data: groups } = useContentCreatorSocialAccountGroups();

  const connectedAccounts = useMemo(
    () => accounts.filter((account) => account.status === 'connected'),
    [accounts],
  );

  const attentionAccounts = useMemo(
    () =>
      accounts.filter((account) =>
        ['error', 'expired', 'disconnected'].includes(account.status),
      ),
    [accounts],
  );

  const connectedIds = useMemo(
    () => new Set(connectedAccounts.map((account) => account.id)),
    [connectedAccounts],
  );

  const activeGroups = useMemo(
    () =>
      (groups ?? []).filter((group) =>
        group.accounts.some((account) => connectedIds.has(account.id)),
      ),
    [groups, connectedIds],
  );

  const accountGroupsMap = useMemo(() => {
    const map = new Map<string, ContentCreatorSocialAccountGroupDto[]>();
    for (const group of groups ?? []) {
      for (const account of group.accounts) {
        if (!connectedIds.has(account.id)) continue;
        const existing = map.get(account.id) ?? [];
        existing.push(group);
        map.set(account.id, existing);
      }
    }
    return map;
  }, [groups, connectedIds]);

  function toggleAccount(accountId: string) {
    onChange(
      selectedAccountIds.includes(accountId)
        ? selectedAccountIds.filter((id) => id !== accountId)
        : [...selectedAccountIds, accountId],
    );
  }

  function toggleGroup(group: ContentCreatorSocialAccountGroupDto) {
    const memberIds = group.accounts
      .map((account) => account.id)
      .filter((id) => connectedIds.has(id));

    const state = groupSelectionState(group, selectedAccountIds, connectedIds);

    if (state === 'all') {
      onChange(selectedAccountIds.filter((id) => !memberIds.includes(id)));
      return;
    }

    onChange([...new Set([...selectedAccountIds, ...memberIds])]);
  }

  function selectAll() {
    onChange(connectedAccounts.map((account) => account.id));
  }

  function clearAll() {
    onChange([]);
  }

  if (connectedAccounts.length === 0 && attentionAccounts.length === 0) {
    return (
      <p className={cn('text-sm text-slate-500', className)}>
        <Link
          href="/dashboard/content-creator/social-accounts/connect"
          className="font-medium text-brand-600 hover:underline dark:text-brand-400"
        >
          Connect accounts
        </Link>{' '}
        to choose publish targets.
      </p>
    );
  }

  if (connectedAccounts.length === 0) {
    return (
      <div className={cn('space-y-3', className)}>
        <p className="text-sm text-slate-500">
          No healthy connected accounts yet. Reconnect a page with publishing
          permission, then return here.
        </p>
        <AttentionAccountsList accounts={attentionAccounts} />
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          {selectedAccountIds.length} of {connectedAccounts.length} account
          {connectedAccounts.length === 1 ? '' : 's'} selected
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={selectAll}>
            Select all
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={clearAll}
            disabled={selectedAccountIds.length === 0}
          >
            Clear
          </Button>
          <Button asChild type="button" size="sm" variant="outline">
            <Link href="/dashboard/content-creator/social-accounts/groups">
              <Settings2 className="mr-1.5 h-3.5 w-3.5" />
              Manage groups
            </Link>
          </Button>
        </div>
      </div>

      {activeGroups.length > 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mb-2 flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-brand-500" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Quick select by group
            </p>
          </div>
          <p className="mb-3 text-xs text-slate-500">
            Tap a group to add or remove all of its connected accounts as
            publish targets.
          </p>
          <div className="flex flex-wrap gap-2">
            {activeGroups.map((group) => {
              const state = groupSelectionState(
                group,
                selectedAccountIds,
                connectedIds,
              );
              const memberCount = group.accounts.filter((account) =>
                connectedIds.has(account.id),
              ).length;
              const color = group.color ?? '#6366f1';

              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => toggleGroup(group)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition',
                    state === 'all'
                      ? 'text-white shadow-sm'
                      : state === 'partial'
                        ? 'bg-white dark:bg-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200',
                  )}
                  style={
                    state === 'all'
                      ? {
                          backgroundColor: color,
                          borderColor: color,
                        }
                      : state === 'partial'
                        ? {
                            borderColor: color,
                            boxShadow: `inset 0 0 0 1px ${color}33`,
                          }
                        : undefined
                  }
                >
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] text-white"
                    style={{ backgroundColor: color }}
                  >
                    <Users className="h-3 w-3" />
                  </span>
                  <span>{group.name}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                      state === 'all'
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                    )}
                  >
                    {memberCount}
                  </span>
                  {state === 'all' ? <Check className="h-3.5 w-3.5" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 px-4 py-3 dark:border-slate-700">
          <p className="text-xs text-slate-500">
            No account groups yet.{' '}
            <Link
              href="/dashboard/content-creator/social-accounts/groups"
              className="font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Create a group
            </Link>{' '}
            to publish to multiple profiles in one click.
          </p>
        </div>
      )}

      <div className="space-y-2">
        {connectedAccounts.map((account) => {
          const checked = selectedAccountIds.includes(account.id);
          const memberGroups = accountGroupsMap.get(account.id) ?? [];

          return (
            <label
              key={account.id}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition',
                checked
                  ? 'border-brand-300 bg-brand-50/60 dark:border-brand-800 dark:bg-brand-950/20'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800',
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={checked}
                onChange={() => toggleAccount(account.id)}
              />
              {isCreatorPlatform(account.platform) ? (
                <SocialPlatformIcon
                  platform={account.platform}
                  className="h-9 w-9 text-xs"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {account.displayName ?? account.username}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <p className="text-xs text-slate-500">
                    {
                      CREATOR_PLATFORM_LABELS[
                        account.platform as CreatorSocialPlatform
                      ]
                    }
                  </p>
                  {memberGroups.map((group) => (
                    <span
                      key={group.id}
                      className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400"
                      style={{
                        backgroundColor: `${group.color ?? '#6366f1'}18`,
                        color: group.color ?? '#6366f1',
                      }}
                    >
                      {group.name}
                    </span>
                  ))}
                </div>
              </div>
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition',
                  checked
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900',
                )}
              >
                {checked ? <Check className="h-3 w-3" /> : null}
              </span>
            </label>
          );
        })}
      </div>

      {attentionAccounts.length > 0 ? (
        <AttentionAccountsList accounts={attentionAccounts} />
      ) : null}
    </div>
  );
}

function AttentionAccountsList({
  accounts,
}: {
  accounts: ContentCreatorSocialAccountDto[];
}) {
  return (
    <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
      <p className="mb-2 text-xs font-medium text-amber-800 dark:text-amber-200">
        Needs reconnect before publishing
      </p>
      <div className="space-y-2">
        {accounts.map((account) => (
          <div
            key={account.id}
            className="flex items-center gap-3 rounded-lg border border-amber-200/70 bg-white/70 px-3 py-2 dark:border-amber-900/40 dark:bg-slate-950/40"
          >
            {isCreatorPlatform(account.platform) ? (
              <SocialPlatformIcon
                platform={account.platform}
                className="h-8 w-8 text-xs opacity-70"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                {account.displayName ?? account.username}
              </p>
              <p className="text-xs text-slate-500">
                {account.healthMessage ??
                  CREATOR_PLATFORM_LABELS[
                    account.platform as CreatorSocialPlatform
                  ]}
              </p>
            </div>
            <Link
              href="/dashboard/content-creator/social-accounts"
              className="shrink-0 text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Fix
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
