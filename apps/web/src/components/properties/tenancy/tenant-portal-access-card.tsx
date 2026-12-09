'use client';

import {
  useDisableResidentPortal,
  useEnableResidentPortal,
  useResidentPortalStatus,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  formatDisplayDateTime,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { Copy, KeyRound } from 'lucide-react';
import { FormEvent, useState } from 'react';

export function TenantPortalAccessCard({ residentId }: { residentId: string }) {
  const { data, isLoading } = useResidentPortalStatus(residentId);
  const enablePortal = useEnableResidentPortal();
  const disablePortal = useDisableResidentPortal();
  const [password, setPassword] = useState('');
  const [revealed, setRevealed] = useState<string | null>(null);

  const loginUrl =
    typeof window !== 'undefined' && data?.loginPath
      ? `${window.location.origin}${data.loginPath}`
      : (data?.loginPath ?? '/portal/login');

  async function handleEnable(event: FormEvent) {
    event.preventDefault();
    try {
      const result = await enablePortal.mutateAsync({
        residentId,
        input: password.trim() ? { password: password.trim() } : {},
      });
      setRevealed(result.temporaryPassword ?? null);
      setPassword('');
      notifyTransactionSuccess(
        result.temporaryPassword
          ? 'Portal access enabled'
          : 'Portal password reset',
        'Share the login link and password with the tenant once. It is not shown again.',
      );
    } catch (error) {
      notifyTransactionError(
        'Could not enable portal access',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  async function handleDisable() {
    try {
      await disablePortal.mutateAsync(residentId);
      setRevealed(null);
      notifyTransactionSuccess('Portal access disabled');
    } catch (error) {
      notifyTransactionError(
        'Could not disable portal',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      notifyTransactionSuccess(`${label} copied`);
    } catch {
      notifyTransactionError(`Could not copy ${label.toLowerCase()}`);
    }
  }

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-brand-600" />
            Tenant portal
          </span>
        }
        action={
          data?.portalEnabled ? (
            <Badge tone="green">Enabled</Badge>
          ) : (
            <Badge tone="gray">Off</Badge>
          )
        }
      />
      <CardBody className="space-y-4">
        <p className="text-sm text-slate-500">
          Gives this tenant a login to view their lease, payment history, and
          request a renewal. They cannot record payments themselves.
        </p>
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading portal status…</p>
        ) : (
          <>
            {data?.portalCode ? (
              <div className="rounded-lg border border-slate-200/80 px-3 py-2 text-sm dark:border-slate-700">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Tenant ID
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <code className="font-semibold tracking-wide">
                    {data.portalCode}
                  </code>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => copyText(data.portalCode, 'Tenant ID')}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ) : null}
            <div className="rounded-lg border border-slate-200/80 px-3 py-2 text-sm dark:border-slate-700">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Login link
              </p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <code className="truncate text-xs">{loginUrl}</code>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => copyText(loginUrl, 'Login link')}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            {data?.lastLoginAt ? (
              <p className="text-xs text-slate-500">
                Last signed in {formatDisplayDateTime(data.lastLoginAt)}
              </p>
            ) : (
              <p className="text-xs text-slate-500">Has not signed in yet.</p>
            )}
            {revealed ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm dark:border-amber-900/60 dark:bg-amber-950/30">
                <p className="text-xs font-medium uppercase tracking-wide text-amber-800 dark:text-amber-200">
                  Temporary password (shown once)
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <code className="font-semibold">{revealed}</code>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => copyText(revealed, 'Password')}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ) : null}
            <form onSubmit={handleEnable} className="space-y-3">
              <Input
                label="Set password (optional)"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Leave blank to generate one"
              />
              <p className="text-xs text-slate-500">
                If you set a password, it needs 8+ characters with upper, lower,
                and a number.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={enablePortal.isPending}>
                  {data?.portalEnabled
                    ? enablePortal.isPending
                      ? 'Resetting…'
                      : 'Reset password'
                    : enablePortal.isPending
                      ? 'Enabling…'
                      : 'Enable portal access'}
                </Button>
                {data?.portalEnabled ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={disablePortal.isPending}
                    onClick={handleDisable}
                  >
                    {disablePortal.isPending ? 'Disabling…' : 'Disable'}
                  </Button>
                ) : null}
              </div>
            </form>
          </>
        )}
      </CardBody>
    </Card>
  );
}
