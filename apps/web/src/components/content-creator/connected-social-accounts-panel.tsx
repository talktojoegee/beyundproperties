'use client';

import { ApiError } from '@saas/api-client';
import { CREATOR_SOCIAL_PLATFORMS } from '@saas/constants';
import {
  ContentCreatorSocialAccountDto,
  useContentCreatorSocialAccounts,
  useDisconnectContentCreatorAccount,
  usePermissions,
  useStartContentCreatorOAuth,
  useSyncContentCreatorPlatformAccounts,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  EmptyRow,
  Input,
  SearchableSelect,
  Table,
  Td,
  Th,
  Tooltip,
  cn,
} from '@saas/ui';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Globe2,
  LayoutGrid,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Unplug,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  formatSocialAccountStatus,
  formatSocialDateTime,
  formatSocialRelativeTime,
  getPlatformLabel,
  isCreatorPlatform,
  SocialPlatformIcon,
  socialAccountStatusTone,
} from './social-platform-ui';

const MANAGE_ACCOUNTS_PERMISSION = 'content-creator:manage_accounts';

type StatusFilter = 'all' | 'connected' | 'attention';

function healthBarTone(score: number): string {
  if (score >= 80) return 'bg-emerald-500';
  if (score >= 50) return 'bg-amber-500';
  return 'bg-rose-500';
}

export function ConnectedSocialAccountsPanel() {
  const {
    data: accounts,
    isLoading,
    isError,
    refetch,
  } = useContentCreatorSocialAccounts();
  const { data: permissions } = usePermissions();
  const disconnect = useDisconnectContentCreatorAccount();
  const startOAuth = useStartContentCreatorOAuth();
  const syncPlatform = useSyncContentCreatorPlatformAccounts();

  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [disconnectTarget, setDisconnectTarget] =
    useState<ContentCreatorSocialAccountDto | null>(null);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);
  const [reconnectingPlatform, setReconnectingPlatform] = useState<
    string | null
  >(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const canManageAccounts =
    permissions?.permissions.includes(MANAGE_ACCOUNTS_PERMISSION) ?? false;

  useEffect(() => {
    const warning = sessionStorage.getItem('creator-oauth-warning');
    if (warning) {
      setActionNotice(warning);
      sessionStorage.removeItem('creator-oauth-warning');
    }
  }, []);

  const hasConnectedFacebook = useMemo(
    () =>
      (accounts ?? []).some(
        (account) =>
          account.platform === 'facebook' && account.status === 'connected',
      ),
    [accounts],
  );

  const summary = useMemo(() => {
    const rows = accounts ?? [];
    const connected = rows.filter((row) => row.status === 'connected').length;
    const needsAttention = rows.filter((row) =>
      ['expired', 'error'].includes(row.status),
    ).length;
    const healthy = rows.filter(
      (row) => row.status === 'connected' && (row.healthScore ?? 100) >= 80,
    ).length;
    const platforms = new Set(rows.map((row) => row.platform)).size;

    return {
      total: rows.length,
      connected,
      needsAttention,
      healthy,
      platforms,
    };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return (accounts ?? []).filter((account) => {
      if (platformFilter && account.platform !== platformFilter) {
        return false;
      }

      if (statusFilter === 'connected' && account.status !== 'connected') {
        return false;
      }

      if (
        statusFilter === 'attention' &&
        !['expired', 'error'].includes(account.status)
      ) {
        return false;
      }

      if (!query) {
        return true;
      }

      const haystack = [
        account.displayName,
        account.username,
        account.platform,
        isCreatorPlatform(account.platform)
          ? getPlatformLabel(account.platform)
          : account.platform,
        account.healthMessage,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [accounts, platformFilter, search, statusFilter]);

  const platformOptions = useMemo(
    () => [
      { value: '', label: 'All platforms' },
      ...CREATOR_SOCIAL_PLATFORMS.map((platform) => ({
        value: platform,
        label: getPlatformLabel(platform),
      })),
    ],
    [],
  );

  const statusOptions = useMemo(
    () => [
      { value: 'all', label: 'All statuses' },
      { value: 'connected', label: 'Connected only' },
      { value: 'attention', label: 'Needs attention' },
    ],
    [],
  );

  async function handleReconnect(account: { id: string; platform: string }) {
    if (!canManageAccounts) return;

    setActionError(null);
    setReconnectingPlatform(account.platform);

    startOAuth.mutate(
      { platform: account.platform, accountId: account.id },
      {
        onSuccess: (result) => {
          window.location.assign(result.authorizationUrl);
        },
        onError: (error) => {
          setReconnectingPlatform(null);
          setActionError(
            error instanceof ApiError
              ? error.message
              : 'Unable to reconnect. Please try again.',
          );
        },
      },
    );
  }

  async function handleDisconnect(accountId: string) {
    setActionError(null);
    setDisconnectingId(accountId);
    try {
      await disconnect.mutateAsync(accountId);
      setDisconnectTarget(null);
    } catch (error) {
      setActionError(
        error instanceof ApiError
          ? error.message
          : 'Unable to disconnect this account.',
      );
    } finally {
      setDisconnectingId(null);
    }
  }

  async function handleSyncFacebookPages() {
    if (!canManageAccounts) return;
    setActionError(null);
    setActionNotice(null);
    try {
      const result = await syncPlatform.mutateAsync('facebook');
      if (result.warning) {
        setActionNotice(result.warning);
      } else {
        setActionNotice(
          result.newlyConnectedCount > 0
            ? `Added ${result.newlyConnectedCount} Facebook Page${result.newlyConnectedCount === 1 ? '' : 's'} (${result.accountCount} total).`
            : `Synced ${result.accountCount} Facebook Page${result.accountCount === 1 ? '' : 's'}.`,
        );
      }
    } catch (error) {
      setActionError(
        error instanceof ApiError
          ? error.message
          : 'Unable to sync Facebook Pages.',
      );
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardBody className="animate-pulse space-y-3">
                <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-8 w-16 rounded bg-slate-200 dark:bg-slate-800" />
              </CardBody>
            </Card>
          ))}
        </div>
        <Card>
          <CardBody className="animate-pulse space-y-4 py-8">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-12 rounded-lg bg-slate-100 dark:bg-slate-900"
              />
            ))}
          </CardBody>
        </Card>
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="border-rose-200 bg-rose-50/70 dark:border-rose-900/40 dark:bg-rose-950/20">
        <CardBody className="flex flex-wrap items-center justify-between gap-4 py-10">
          <div className="flex items-start gap-3 text-sm text-rose-800 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-medium">Unable to load connected accounts</p>
              <p className="mt-1 text-rose-700/80 dark:text-rose-300/80">
                Check your connection and try again.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </CardBody>
      </Card>
    );
  }

  if ((accounts?.length ?? 0) === 0) {
    return (
      <div className="space-y-6">
        <ComplianceStrip />
        <Card className="overflow-hidden border-brand-100 bg-gradient-to-br from-brand-50/60 via-white to-sky-50/40 dark:border-brand-900/40 dark:from-brand-950/20 dark:via-slate-950 dark:to-slate-950">
          <CardBody className="py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
              <Globe2 className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-xl font-semibold text-slate-900 dark:text-white">
              No social accounts connected
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Connect profiles and pages through official OAuth sign-in. We
              never store your social network passwords, and you can revoke
              access at any time from the platform provider.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild>
                <Link href="/dashboard/content-creator/social-accounts/connect">
                  <Link2 className="mr-2 h-4 w-4" />
                  Connect your first account
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/dashboard/content-creator/social-accounts/health">
                  <Activity className="mr-2 h-4 w-4" />
                  View account health
                </Link>
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ComplianceStrip />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Connected accounts"
          value={summary.connected}
          hint={`${summary.total} total`}
          icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
        />
        <SummaryCard
          label="Healthy connections"
          value={summary.healthy}
          hint="Health score 80+"
          icon={<ShieldCheck className="h-5 w-5 text-brand-600" />}
        />
        <SummaryCard
          label="Needs attention"
          value={summary.needsAttention}
          hint="Expired or error state"
          icon={<AlertCircle className="h-5 w-5 text-amber-600" />}
          highlight={summary.needsAttention > 0}
        />
        <SummaryCard
          label="Platforms linked"
          value={summary.platforms}
          hint="Unique networks"
          icon={<LayoutGrid className="h-5 w-5 text-sky-600" />}
        />
      </div>

      {!canManageAccounts ? (
        <Card className="border-amber-200 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/20">
          <CardBody className="flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              You have read-only access. Ask a workspace administrator for{' '}
              <span className="font-medium">social account management</span>{' '}
              permission to connect, reconnect, or disconnect accounts.
            </p>
          </CardBody>
        </Card>
      ) : null}

      {actionError ? (
        <Card className="border-rose-200 bg-rose-50/70 dark:border-rose-900/40 dark:bg-rose-950/20">
          <CardBody className="flex items-start gap-3 text-sm text-rose-800 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1">{actionError}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setActionError(null)}
            >
              Dismiss
            </Button>
          </CardBody>
        </Card>
      ) : null}

      {actionNotice ? (
        <Card className="border-sky-200 bg-sky-50/70 dark:border-sky-900/40 dark:bg-sky-950/20">
          <CardBody className="flex items-start gap-3 text-sm text-sky-900 dark:text-sky-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1">{actionNotice}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setActionNotice(null)}
            >
              Dismiss
            </Button>
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="space-y-4 border-b border-slate-200/80 px-6 py-5 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Connected accounts registry
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Manage publishing destinations, connection health, and access
                lifecycle for your workspace.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline">
                <Link href="/dashboard/content-creator/social-accounts/health">
                  <Activity className="mr-2 h-4 w-4" />
                  Health
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/dashboard/content-creator/social-accounts/groups">
                  <Users className="mr-2 h-4 w-4" />
                  Groups
                </Link>
              </Button>
              {canManageAccounts && hasConnectedFacebook ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={syncPlatform.isPending}
                  onClick={() => void handleSyncFacebookPages()}
                >
                  {syncPlatform.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-2 h-4 w-4" />
                  )}
                  Sync Facebook Pages
                </Button>
              ) : null}
              {canManageAccounts ? (
                <Button asChild size="sm">
                  <Link href="/dashboard/content-creator/social-accounts/connect">
                    <Link2 className="mr-2 h-4 w-4" />
                    Connect account
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_180px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, handle, or platform…"
                className="pl-9"
                aria-label="Search connected accounts"
              />
            </div>
            <SearchableSelect
              value={platformFilter}
              onChange={setPlatformFilter}
              options={platformOptions}
              placeholder="Platform"
            />
            <SearchableSelect
              value={statusFilter}
              onChange={(value) => setStatusFilter(value as StatusFilter)}
              options={statusOptions}
              placeholder="Status"
            />
          </div>
        </CardHeader>

        <CardBody className="p-0">
          <Table bordered striped>
            <thead>
              <tr>
                <Th>Account</Th>
                <Th>Platform</Th>
                <Th>Status</Th>
                <Th>Health</Th>
                <Th>Connected</Th>
                <Th>Last synced</Th>
                {canManageAccounts ? (
                  <Th className="text-right">Actions</Th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {filteredAccounts.length === 0 ? (
                <EmptyRow
                  colSpan={canManageAccounts ? 7 : 6}
                  message="No accounts match your filters."
                />
              ) : (
                filteredAccounts.map((account) => (
                  <AccountRow
                    key={account.id}
                    account={account}
                    canManageAccounts={canManageAccounts}
                    disconnecting={disconnectingId === account.id}
                    reconnecting={reconnectingPlatform === account.platform}
                    oauthPending={startOAuth.isPending}
                    onDisconnect={() => setDisconnectTarget(account)}
                    onReconnect={() => void handleReconnect(account)}
                  />
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <Dialog
        open={Boolean(disconnectTarget)}
        onClose={() => setDisconnectTarget(null)}
        title="Disconnect social account?"
        description="Publishing and scheduled posts targeting this account will stop until you reconnect."
        size="md"
      >
        {disconnectTarget ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="font-medium text-slate-900 dark:text-white">
                {disconnectTarget.displayName ??
                  disconnectTarget.username ??
                  'Connected account'}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {isCreatorPlatform(disconnectTarget.platform)
                  ? getPlatformLabel(disconnectTarget.platform)
                  : disconnectTarget.platform}
                {disconnectTarget.username
                  ? ` · @${disconnectTarget.username}`
                  : ''}
              </p>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              You can reconnect at any time through the official OAuth flow. No
              password data is retained by this workspace.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDisconnectTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={disconnectingId === disconnectTarget.id}
                onClick={() => void handleDisconnect(disconnectTarget.id)}
              >
                {disconnectingId === disconnectTarget.id ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Unplug className="mr-2 h-4 w-4" />
                )}
                Disconnect account
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}

function ComplianceStrip() {
  return (
    <Card className="border-slate-200/80 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/40">
      <CardBody className="flex flex-wrap items-start gap-4 py-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
          <ShieldCheck className="h-5 w-5 text-brand-600" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Secure OAuth connections · GDPR-aligned data handling
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Accounts are linked through each platform&apos;s official
            authorization service. Access tokens are encrypted at rest. You
            control consent and can revoke access from the provider or
            disconnect here at any time.
          </p>
        </div>
      </CardBody>
    </Card>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  icon,
  highlight = false,
}: {
  label: string;
  value: number;
  hint: string;
  icon: ReactNode;
  highlight?: boolean;
}) {
  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          {icon}
        </div>
        <p
          className={cn(
            'text-3xl font-semibold tracking-tight',
            highlight ? 'text-amber-600' : 'text-slate-900 dark:text-white',
          )}
        >
          {value}
        </p>
        <p className="text-xs text-slate-500">{hint}</p>
      </CardBody>
    </Card>
  );
}

function AccountRow({
  account,
  canManageAccounts,
  disconnecting,
  reconnecting,
  oauthPending,
  onDisconnect,
  onReconnect,
}: {
  account: ContentCreatorSocialAccountDto;
  canManageAccounts: boolean;
  disconnecting: boolean;
  reconnecting: boolean;
  oauthPending: boolean;
  onDisconnect: () => void;
  onReconnect: () => void;
}) {
  if (!isCreatorPlatform(account.platform)) {
    return null;
  }

  const platform = account.platform;
  const needsConnect = account.status === 'disconnected';
  const needsReconnect = ['expired', 'error'].includes(account.status);
  const healthScore =
    account.healthScore ?? (account.status === 'connected' ? 100 : 0);

  return (
    <tr>
      <Td>
        <div className="flex min-w-[220px] items-center gap-3">
          {account.profileImageUrl ? (
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-slate-200 dark:ring-slate-700">
              <Image
                src={account.profileImageUrl}
                alt=""
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          ) : (
            <SocialPlatformIcon
              platform={platform}
              className="h-10 w-10 text-xs"
            />
          )}
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900 dark:text-white">
              {account.displayName ?? account.username ?? 'Connected account'}
            </p>
            {account.username ? (
              <p className="truncate text-xs text-slate-500">
                @{account.username}
              </p>
            ) : null}
          </div>
        </div>
      </Td>
      <Td>
        <div className="flex items-center gap-2 whitespace-nowrap">
          <SocialPlatformIcon
            platform={platform}
            className="h-8 w-8 text-[10px]"
          />
          <span className="font-medium text-slate-700 dark:text-slate-200">
            {getPlatformLabel(platform)}
          </span>
        </div>
      </Td>
      <Td>
        <Badge tone={socialAccountStatusTone(account.status)}>
          {formatSocialAccountStatus(account.status)}
        </Badge>
      </Td>
      <Td>
        <div className="min-w-[120px]">
          <div className="mb-1 flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {healthScore}%
            </span>
            <span className="truncate text-slate-500">
              {account.healthMessage ?? '—'}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                healthBarTone(healthScore),
              )}
              style={{ width: `${Math.max(0, Math.min(100, healthScore))}%` }}
            />
          </div>
        </div>
      </Td>
      <Td>
        <Tooltip content={formatSocialDateTime(account.connectedAt)}>
          <span className="cursor-default whitespace-nowrap text-slate-700 dark:text-slate-300">
            {formatSocialRelativeTime(account.connectedAt)}
          </span>
        </Tooltip>
      </Td>
      <Td>
        <Tooltip content={formatSocialDateTime(account.lastSyncedAt)}>
          <span className="cursor-default whitespace-nowrap text-slate-700 dark:text-slate-300">
            {formatSocialRelativeTime(account.lastSyncedAt)}
          </span>
        </Tooltip>
      </Td>
      {canManageAccounts ? (
        <Td className="text-right">
          <div className="flex justify-end gap-2">
            {needsConnect || needsReconnect ? (
              <Button
                type="button"
                size="sm"
                disabled={reconnecting || oauthPending}
                onClick={onReconnect}
              >
                {reconnecting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : needsConnect ? (
                  <Link2 className="mr-2 h-4 w-4" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                {needsConnect ? 'Connect' : 'Reconnect'}
              </Button>
            ) : null}
            {!needsConnect ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disconnecting}
                onClick={onDisconnect}
              >
                {disconnecting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Unplug className="mr-2 h-4 w-4" />
                )}
                Disconnect
              </Button>
            ) : null}
          </div>
        </Td>
      ) : null}
    </tr>
  );
}
