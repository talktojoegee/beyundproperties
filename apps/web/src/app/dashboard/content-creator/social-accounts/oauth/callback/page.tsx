'use client';

import { ApiError } from '@saas/api-client';
import { ContentCreatorSocialAccountDto } from '@saas/hooks';
import { Button, Card, CardBody } from '@saas/ui';
import { ensureSession, getApiClient, useAuth } from '@saas/web-auth';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../../../components/content-creator/content-creator-addon-gate';

const inflightOAuthCompletions = new Map<
  string,
  Promise<
    ContentCreatorSocialAccountDto & {
      accountCount?: number;
      newlyConnectedCount?: number;
      warning?: string;
    }
  >
>();

function completeOAuthOnce(code: string, state: string) {
  const existing = inflightOAuthCompletions.get(state);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    const authed = await ensureSession();
    if (!authed) {
      throw new ApiError(
        'Unauthorized',
        'Your session expired while connecting. Sign in and try again.',
        401,
      );
    }

    return getApiClient().post<
      ContentCreatorSocialAccountDto & {
        accountCount?: number;
        newlyConnectedCount?: number;
        warning?: string;
      }
    >('/content-creator/social-accounts/oauth/callback', { code, state });
  })().finally(() => {
    inflightOAuthCompletions.delete(state);
  });

  inflightOAuthCompletions.set(state, promise);
  return promise;
}

function OAuthCallbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { hydrated } = useAuth();

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const oauthError = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');

  const [status, setStatus] = useState<
    'waiting' | 'completing' | 'success' | 'error'
  >('waiting');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (oauthError) {
      return;
    }

    if (!hydrated) {
      return;
    }

    if (!code || !state) {
      setStatus('error');
      setErrorMessage(
        'Missing authorization details from the social network. Go back to Connect and try again.',
      );
      return;
    }

    const successKey = `creator-oauth-success:${state}`;
    if (sessionStorage.getItem(successKey) === '1') {
      router.replace('/dashboard/content-creator/social-accounts');
      return;
    }

    let cancelled = false;
    setStatus('completing');

    void completeOAuthOnce(code, state)
      .then(async (result) => {
        if (cancelled) {
          return;
        }

        sessionStorage.setItem(successKey, '1');
        if (result.warning) {
          sessionStorage.setItem('creator-oauth-warning', result.warning);
        } else if (
          typeof result.accountCount === 'number' &&
          result.accountCount > 1
        ) {
          sessionStorage.setItem(
            'creator-oauth-warning',
            `Connected ${result.accountCount} Facebook Pages.`,
          );
        } else {
          sessionStorage.removeItem('creator-oauth-warning');
        }
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ['content-creator', 'social-accounts'],
          }),
          queryClient.invalidateQueries({
            queryKey: ['content-creator', 'overview'],
          }),
          queryClient.invalidateQueries({
            queryKey: ['content-creator', 'social-account-health'],
          }),
          queryClient.invalidateQueries({
            queryKey: ['content-creator', 'social-account-groups'],
          }),
        ]);

        setStatus('success');
        router.replace('/dashboard/content-creator/social-accounts');
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        setStatus('error');
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : error instanceof Error
              ? error.message
              : 'Unable to complete OAuth connection.',
        );
      });

    return () => {
      cancelled = true;
    };
  }, [hydrated, code, state, oauthError, queryClient, router]);

  if (oauthError) {
    const linkedInScopeHelp =
      oauthError === 'invalid_scope_error'
        ? 'LinkedIn rejected the permissions we requested (openid, profile, email, w_member_social). In the LinkedIn Developer Portal, open your app → Products and request access to both "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn", then try again.'
        : null;

    return (
      <Card>
        <CardBody className="py-12 text-center">
          <XCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h3 className="mt-4 text-lg font-semibold">Connection failed</h3>
          <p className="mt-2 text-sm text-slate-600">
            {errorDescription
              ? decodeURIComponent(errorDescription.replace(/\+/g, ' '))
              : 'Authorization was cancelled or denied.'}
          </p>
          {linkedInScopeHelp ? (
            <p className="mx-auto mt-3 max-w-lg text-sm text-slate-500">
              {linkedInScopeHelp}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-slate-400">
            Error code: {oauthError}
          </p>
          <Button asChild className="mt-6">
            <Link href="/dashboard/content-creator/social-accounts/connect">
              Try again
            </Link>
          </Button>
        </CardBody>
      </Card>
    );
  }

  if (status === 'error') {
    return (
      <Card>
        <CardBody className="py-12 text-center">
          <XCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h3 className="mt-4 text-lg font-semibold">Connection failed</h3>
          <p className="mt-2 text-sm text-slate-600">
            {errorMessage ?? 'Unable to complete OAuth connection.'}
          </p>
          <Button asChild className="mt-6">
            <Link href="/dashboard/content-creator/social-accounts/connect">
              Try again
            </Link>
          </Button>
        </CardBody>
      </Card>
    );
  }

  if (status === 'success') {
    return (
      <Card>
        <CardBody className="py-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-4 text-lg font-semibold">Connected successfully</h3>
          <Button asChild className="mt-6">
            <Link href="/dashboard/content-creator/social-accounts">
              View accounts
            </Link>
          </Button>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardBody className="flex flex-col items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        <p className="mt-4 text-sm text-slate-600">
          {!hydrated ? 'Restoring your session…' : 'Completing connection…'}
        </p>
      </CardBody>
    </Card>
  );
}

export default function OAuthCallbackPage() {
  return (
    <ContentCreatorAddonGate
      title="Connecting account"
      description="Finalizing your social account connection."
    >
      <Suspense
        fallback={
          <Card>
            <CardBody className="py-12 text-center text-sm text-slate-500">
              Loading…
            </CardBody>
          </Card>
        }
      >
        <OAuthCallbackContent />
      </Suspense>
    </ContentCreatorAddonGate>
  );
}
