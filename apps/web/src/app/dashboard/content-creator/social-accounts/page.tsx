'use client';

import {
  useContentCreatorSocialAccounts,
  useContentCreatorSocialProviders,
  useDisconnectContentCreatorAccount,
  useStartContentCreatorOAuth,
} from '@saas/hooks';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { Badge, Button, Card, CardBody, cn } from '@saas/ui';
import { CheckCircle2, Link2, Loader2, Unplug, XCircle } from 'lucide-react';
import Link from 'next/link';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

function statusTone(status: string): 'green' | 'red' | 'gray' | 'amber' {
  switch (status) {
    case 'connected':
      return 'green';
    case 'expired':
    case 'error':
      return 'red';
    case 'disconnected':
      return 'gray';
    default:
      return 'amber';
  }
}

export default function ContentCreatorSocialAccountsPage() {
  const { data: accounts, isLoading } = useContentCreatorSocialAccounts();
  const { data: providers } = useContentCreatorSocialProviders();
  const disconnect = useDisconnectContentCreatorAccount();

  return (
    <ContentCreatorAddonGate
      title="Social accounts"
      description="Connected profiles and pages for publishing."
      action={
        <Button asChild>
          <Link href="/dashboard/content-creator/social-accounts/connect">
            <Link2 className="mr-2 h-4 w-4" />
            Connect account
          </Link>
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
        </div>
      ) : (accounts?.length ?? 0) === 0 ? (
        <Card>
          <CardBody className="py-12 text-center">
            <Link2 className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
              No social accounts connected
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Connect your first social account and start publishing everywhere
              from one workspace.
            </p>
            <Button asChild className="mt-6">
              <Link href="/dashboard/content-creator/social-accounts/connect">
                Connect account
              </Link>
            </Button>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {accounts?.map((account) => (
            <Card key={account.id}>
              <CardBody>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {
                        CREATOR_PLATFORM_LABELS[
                          account.platform as CreatorSocialPlatform
                        ]
                      }
                    </p>
                    <h3 className="mt-1 font-semibold text-slate-900 dark:text-white">
                      {account.displayName ??
                        account.username ??
                        'Connected account'}
                    </h3>
                    {account.username ? (
                      <p className="text-sm text-slate-500">
                        @{account.username}
                      </p>
                    ) : null}
                  </div>
                  <Badge tone={statusTone(account.status)}>
                    {account.status}
                  </Badge>
                </div>
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                  {account.healthMessage ?? 'Account status unknown'}
                </p>
                <div className="mt-4 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={disconnect.isPending}
                    onClick={() => disconnect.mutate(account.id)}
                  >
                    <Unplug className="mr-2 h-4 w-4" />
                    Disconnect
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {providers && providers.length > 0 ? (
        <Card className="mt-6">
          <CardBody>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Provider configuration
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {providers.map((provider) => (
                <div
                  key={provider.platform}
                  className={cn(
                    'rounded-xl border px-4 py-3',
                    provider.configured
                      ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                      : 'border-slate-200 dark:border-slate-800',
                  )}
                >
                  <div className="flex items-center gap-2">
                    {provider.configured ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-slate-400" />
                    )}
                    <span className="font-medium text-slate-900 dark:text-white">
                      {provider.label}
                    </span>
                  </div>
                  {!provider.configured &&
                  provider.missingEnvVars.length > 0 ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Not configured — set {provider.missingEnvVars.join(', ')}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      ) : null}
    </ContentCreatorAddonGate>
  );
}
