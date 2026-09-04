'use client';

import { ApiError } from '@saas/api-client';
import {
  useContentCreatorSocialAccountHealth,
  usePermissions,
  useStartContentCreatorOAuth,
} from '@saas/hooks';
import { Badge, Button, Card, CardBody, cn } from '@saas/ui';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  formatSocialAccountStatus,
  isCreatorPlatform,
  SocialPlatformIcon,
  socialAccountStatusTone,
} from './social-platform-ui';

const MANAGE_ACCOUNTS_PERMISSION = 'content-creator:manage_accounts';

function healthTone(score: number): 'green' | 'amber' | 'red' {
  if (score >= 80) return 'green';
  if (score >= 50) return 'amber';
  return 'red';
}

export function SocialAccountHealthPanel() {
  const { data: healthRows, isLoading } =
    useContentCreatorSocialAccountHealth();
  const { data: permissions } = usePermissions();
  const startOAuth = useStartContentCreatorOAuth();

  const [reconnectingPlatform, setReconnectingPlatform] = useState<
    string | null
  >(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const canManageAccounts =
    permissions?.permissions.includes(MANAGE_ACCOUNTS_PERMISSION) ?? false;

  const summary = useMemo(() => {
    const rows = healthRows ?? [];
    const healthy = rows.filter((row) => row.healthScore >= 80).length;
    const attention = rows.filter((row) => row.healthScore < 80).length;
    return { total: rows.length, healthy, attention };
  }, [healthRows]);

  async function handleReconnect(row: { id: string; platform: string }) {
    if (!canManageAccounts) return;

    setActionError(null);
    setReconnectingPlatform(row.platform);

    startOAuth.mutate(
      { platform: row.platform, accountId: row.id },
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

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if ((healthRows?.length ?? 0) === 0) {
    return (
      <Card>
        <CardBody className="py-14 text-center">
          <Activity className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
            No accounts to monitor yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Connect a social account first. We will track connection health and
            alert you when something needs attention.
          </p>
          <Button asChild className="mt-6">
            <Link href="/dashboard/content-creator/social-accounts/connect">
              Connect account
            </Link>
          </Button>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Healthy</p>
            <p className="text-2xl font-bold text-emerald-600">
              {summary.healthy}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Needs attention</p>
            <p className="text-2xl font-bold text-amber-600">
              {summary.attention}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Total monitored</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">
              {summary.total}
            </p>
          </CardBody>
        </Card>
      </div>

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

      <div className="grid gap-4">
        {healthRows?.map((row) => {
          if (!isCreatorPlatform(row.platform)) return null;

          const tone = healthTone(row.healthScore);
          const needsReconnect = row.healthScore < 80;

          return (
            <Card key={row.id}>
              <CardBody className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <SocialPlatformIcon platform={row.platform} />
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        {row.displayName ?? 'Connected account'}
                      </h3>
                      <p className="text-sm text-slate-500">
                        {row.healthMessage}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={socialAccountStatusTone(row.status)}>
                      {formatSocialAccountStatus(row.status)}
                    </Badge>
                    {tone === 'green' ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <AlertCircle
                        className={cn(
                          'h-5 w-5',
                          tone === 'amber' ? 'text-amber-500' : 'text-rose-500',
                        )}
                      />
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                    <span>Health score</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {row.healthScore}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        tone === 'green' && 'bg-emerald-500',
                        tone === 'amber' && 'bg-amber-500',
                        tone === 'red' && 'bg-rose-500',
                      )}
                      style={{
                        width: `${Math.max(0, Math.min(100, row.healthScore))}%`,
                      }}
                    />
                  </div>
                </div>

                {canManageAccounts && needsReconnect ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      reconnectingPlatform === row.platform ||
                      startOAuth.isPending
                    }
                    onClick={() => void handleReconnect(row)}
                  >
                    {reconnectingPlatform === row.platform ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="mr-2 h-4 w-4" />
                    )}
                    Reconnect account
                  </Button>
                ) : null}
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
