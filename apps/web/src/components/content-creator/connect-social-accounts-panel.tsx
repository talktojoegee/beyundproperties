'use client';

import { ApiError } from '@saas/api-client';
import {
  ContentCreatorSocialAccountDto,
  useContentCreatorSocialAccounts,
  useContentCreatorSocialProviders,
  usePermissions,
  useStartContentCreatorOAuth,
} from '@saas/hooks';
import { Badge, Button, Card, CardBody, cn } from '@saas/ui';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  getCapabilityLabels,
  isCreatorPlatform,
  mergeSocialProviders,
  SOCIAL_PLATFORM_DESCRIPTIONS,
  SocialPlatformIcon,
} from './social-platform-ui';

const MANAGE_ACCOUNTS_PERMISSION = 'content-creator:manage_accounts';

const STEPS = [
  {
    title: 'Choose a platform',
    description: 'Pick the social network you want to publish to.',
  },
  {
    title: 'Sign in securely',
    description: 'You will be redirected to the official login page.',
  },
  {
    title: 'Start publishing',
    description: 'Your account appears in Connected Accounts instantly.',
  },
] as const;

export function ConnectSocialAccountsPanel() {
  const {
    data: apiProviders,
    isLoading: providersLoading,
    isError: providersError,
    refetch: refetchProviders,
  } = useContentCreatorSocialProviders();
  const { data: accounts, isLoading: accountsLoading } =
    useContentCreatorSocialAccounts();
  const { data: permissions } = usePermissions();
  const startOAuth = useStartContentCreatorOAuth();

  const [connectError, setConnectError] = useState<string | null>(null);
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(
    null,
  );

  const canManageAccounts =
    permissions?.permissions.includes(MANAGE_ACCOUNTS_PERMISSION) ?? false;

  const providers = useMemo(
    () => mergeSocialProviders(apiProviders),
    [apiProviders],
  );

  const connectedAccounts = useMemo(
    () => (accounts ?? []).filter((account) => account.status === 'connected'),
    [accounts],
  );

  const connectedCountByPlatform = useMemo(() => {
    const map = new Map<string, number>();
    for (const account of connectedAccounts) {
      map.set(account.platform, (map.get(account.platform) ?? 0) + 1);
    }
    return map;
  }, [connectedAccounts]);

  const primaryConnectedByPlatform = useMemo(() => {
    const map = new Map<string, ContentCreatorSocialAccountDto>();
    for (const account of connectedAccounts) {
      if (!map.has(account.platform)) {
        map.set(account.platform, account);
      }
    }
    return map;
  }, [connectedAccounts]);

  const readyProviders = providers.filter((provider) => provider.configured);
  const upcomingProviders = providers.filter(
    (provider) => !provider.configured,
  );

  async function handleConnect(platform: string) {
    if (!canManageAccounts) {
      setConnectError(
        'You need permission to connect accounts. Ask your workspace admin to grant social account access.',
      );
      return;
    }

    setConnectError(null);
    setConnectingPlatform(platform);

    startOAuth.mutate(platform, {
      onSuccess: (result) => {
        window.location.assign(result.authorizationUrl);
      },
      onError: (error) => {
        setConnectingPlatform(null);
        setConnectError(
          error instanceof ApiError
            ? error.message
            : 'Unable to start connection. Please try again.',
        );
      },
    });
  }

  const loading = providersLoading || accountsLoading;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-brand-100 bg-gradient-to-br from-brand-50/80 via-white to-sky-50/50 dark:border-brand-900/40 dark:from-brand-950/30 dark:via-slate-950 dark:to-slate-950">
        <CardBody className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-brand-700 shadow-sm dark:bg-slate-900/80 dark:text-brand-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Secure OAuth — we never see your password
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Connect in three simple steps
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Link your social profiles once, then publish and schedule from
                Content Creator Suite.
              </p>
            </div>
            {(accounts?.length ?? 0) > 0 ? (
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/content-creator/social-accounts">
                  View connected ({accounts?.length})
                </Link>
              </Button>
            ) : null}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <div
                key={step.title}
                className="rounded-2xl border border-white/70 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
                  {index + 1}
                </div>
                <p className="font-medium text-slate-900 dark:text-white">
                  {step.title}
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      {!canManageAccounts ? (
        <Card className="border-amber-200 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/20">
          <CardBody className="flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              You can view connected accounts, but only users with social
              account management permission can add new connections. Contact
              your administrator if you need access.
            </p>
          </CardBody>
        </Card>
      ) : null}

      {connectError ? (
        <Card className="border-rose-200 bg-rose-50/70 dark:border-rose-900/40 dark:bg-rose-950/20">
          <CardBody className="flex items-start gap-3 text-sm text-rose-800 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">
              <p>{connectError}</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConnectError(null)}
            >
              Dismiss
            </Button>
          </CardBody>
        </Card>
      ) : null}

      {providersError ? (
        <Card className="border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20">
          <CardBody className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                We could not refresh provider status, but you can still browse
                available platforms below.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void refetchProviders()}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </CardBody>
        </Card>
      ) : null}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index}>
              <CardBody className="animate-pulse space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-slate-200 dark:bg-slate-800" />
                  <div className="h-5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-900" />
                <div className="h-10 w-full rounded bg-slate-100 dark:bg-slate-900" />
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand-600" />
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                Ready to connect
              </h3>
              <Badge tone="green">{readyProviders.length}</Badge>
            </div>

            {readyProviders.length === 0 ? (
              <Card>
                <CardBody className="py-10 text-center">
                  <Lock className="mx-auto h-8 w-8 text-slate-400" />
                  <h4 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                    Social connections are being set up
                  </h4>
                  <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-400">
                    Your workspace administrator needs to enable OAuth for the
                    platforms you want to use. Once configured, they will appear
                    here with a one-click connect button.
                  </p>
                </CardBody>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {readyProviders.map((provider) => (
                  <PlatformConnectCard
                    key={provider.platform}
                    provider={provider}
                    connected={primaryConnectedByPlatform.get(
                      provider.platform,
                    )}
                    connectedCount={
                      connectedCountByPlatform.get(provider.platform) ?? 0
                    }
                    canManageAccounts={canManageAccounts}
                    connecting={connectingPlatform === provider.platform}
                    disabled={startOAuth.isPending}
                    onConnect={() => void handleConnect(provider.platform)}
                  />
                ))}
              </div>
            )}
          </section>

          {upcomingProviders.length > 0 ? (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Coming soon in your workspace
                </h3>
                <Badge tone="gray">{upcomingProviders.length}</Badge>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {upcomingProviders.map((provider) => (
                  <PlatformConnectCard
                    key={provider.platform}
                    provider={provider}
                    connected={primaryConnectedByPlatform.get(
                      provider.platform,
                    )}
                    connectedCount={
                      connectedCountByPlatform.get(provider.platform) ?? 0
                    }
                    canManageAccounts={false}
                    connecting={false}
                    disabled
                    onConnect={() => undefined}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function PlatformConnectCard({
  provider,
  connected,
  connectedCount,
  canManageAccounts,
  connecting,
  disabled,
  onConnect,
}: {
  provider: {
    platform: string;
    label: string;
    configured: boolean;
  };
  connected?: ContentCreatorSocialAccountDto;
  connectedCount: number;
  canManageAccounts: boolean;
  connecting: boolean;
  disabled: boolean;
  onConnect: () => void;
}) {
  if (!isCreatorPlatform(provider.platform)) {
    return null;
  }

  const platform = provider.platform;
  const capabilities = getCapabilityLabels(platform);
  const isConnected = connectedCount > 0;
  // Facebook/Instagram can link multiple Pages — always allow adding more.
  const allowsMultiple =
    platform === 'facebook' ||
    platform === 'instagram' ||
    platform === 'linkedin';
  const canConnect =
    provider.configured &&
    canManageAccounts &&
    !disabled &&
    (!isConnected || allowsMultiple);

  return (
    <Card
      className={cn(
        'transition-shadow hover:shadow-md',
        provider.configured
          ? 'border-slate-200 dark:border-slate-800'
          : 'border-dashed border-slate-200 opacity-90 dark:border-slate-800',
      )}
    >
      <CardBody className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <SocialPlatformIcon platform={platform} />
            <div>
              <h4 className="font-semibold text-slate-900 dark:text-white">
                {provider.label}
              </h4>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {SOCIAL_PLATFORM_DESCRIPTIONS[platform]}
              </p>
            </div>
          </div>
          {isConnected ? (
            <Badge tone="green">Connected</Badge>
          ) : provider.configured ? (
            <Badge tone="brand">Available</Badge>
          ) : (
            <Badge tone="gray">Setup required</Badge>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {capabilities.slice(0, 4).map((cap) => (
            <span
              key={cap}
              className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            >
              {cap}
            </span>
          ))}
        </div>

        {isConnected ? (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-sm text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4" />
              {connectedCount === 1
                ? (connected?.displayName ?? connected?.username ?? 'Connected')
                : `${connectedCount} accounts connected`}
            </div>
            {connectedCount === 1 && connected?.username ? (
              <p className="mt-1 text-emerald-800/80 dark:text-emerald-300/80">
                @{connected.username}
              </p>
            ) : null}
            {platform === 'facebook' && connectedCount > 0 ? (
              <p className="mt-2 text-xs text-emerald-800/70 dark:text-emerald-300/70">
                After connecting another Page in Meta, open Connected Accounts
                and click Sync Facebook Pages if it does not appear.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-auto pt-5">
          {canConnect ? (
            <Button
              type="button"
              className="w-full"
              disabled={connecting || disabled}
              onClick={onConnect}
            >
              {connecting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="mr-2 h-4 w-4" />
              )}
              {isConnected
                ? `Connect another ${provider.label} page`
                : `Connect ${provider.label}`}
            </Button>
          ) : isConnected ? (
            <Button asChild variant="outline" className="w-full">
              <Link href="/dashboard/content-creator/social-accounts">
                Manage account
              </Link>
            </Button>
          ) : (
            <Button type="button" className="w-full" variant="outline" disabled>
              {provider.configured
                ? 'Already connected or unavailable'
                : 'Not available yet'}
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
