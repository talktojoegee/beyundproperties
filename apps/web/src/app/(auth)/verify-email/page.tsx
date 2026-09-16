'use client';

import { verifyEmail } from '@saas/web-auth';
import { ApiError } from '@saas/api-client';
import { Button } from '@saas/ui';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { AuthSplitLayout } from '../../../components/auth/auth-split-layout';

type VerifyState = 'loading' | 'success' | 'error' | 'missing';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const [state, setState] = useState<VerifyState>(
    token ? 'loading' : 'missing',
  );
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setState('missing');
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const result = await verifyEmail({ token });
        if (cancelled) return;
        setMessage(result.message || 'Email verified successfully');
        setState('success');
      } catch (err) {
        if (cancelled) return;
        const text =
          err instanceof ApiError
            ? err.message
            : 'This verification link is invalid or has expired.';
        setMessage(text);
        setState('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {state === 'success'
            ? 'Email verified'
            : state === 'loading'
              ? 'Verifying email'
              : 'Verification needed'}
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {state === 'loading'
            ? 'Please wait while we confirm your email address.'
            : state === 'success'
              ? 'Your account is confirmed. You can continue to your workspace.'
              : state === 'missing'
                ? 'This link is missing a verification token. Open the latest email we sent you, or sign in to keep using your workspace.'
                : 'We could not verify this link. You can still sign in — email verification is optional.'}
        </p>
      </div>

      {message && state !== 'loading' ? (
        <div
          className={
            state === 'success'
              ? 'rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
          }
        >
          {message}
        </div>
      ) : null}

      {state === 'loading' ? (
        <div className="flex justify-center py-6">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/login" className="w-full sm:w-auto">
            <Button type="button" className="w-full">
              {state === 'success' ? 'Continue to sign in' : 'Sign in'}
            </Button>
          </Link>
          {state === 'success' ? (
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button type="button" variant="outline" className="w-full">
                Open dashboard
              </Button>
            </Link>
          ) : null}
        </div>
      )}

      {state !== 'loading' && state !== 'success' ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Already registered?{' '}
          <Link
            href="/login"
            className="font-medium text-brand-700 hover:underline dark:text-brand-400"
          >
            Sign in without verifying
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthSplitLayout promoVariant="login">
      <Suspense
        fallback={
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          </div>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </AuthSplitLayout>
  );
}
