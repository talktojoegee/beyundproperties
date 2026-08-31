'use client';

import { navigateAfterAuth, refreshSession, useAuth } from '@saas/web-auth';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AuthSplitLayout } from '../../../components/auth/auth-split-layout';

export default function OAuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, hydrated } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(true);

  useEffect(() => {
    const oauthError = searchParams.get('error');
    if (oauthError) {
      setError(oauthError);
      setIsCompleting(false);
      return;
    }

    if (hydrated && isAuthenticated) {
      navigateAfterAuth(router);
      return;
    }

    let cancelled = false;

    void (async () => {
      const session = await refreshSession();
      if (cancelled) {
        return;
      }

      if (session) {
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('saas-skip-tour-once', '1');
        }
        navigateAfterAuth(router);
        return;
      }

      setError('Sign-in could not be completed. Please try again.');
      setIsCompleting(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrated, isAuthenticated, router, searchParams]);

  return (
    <AuthSplitLayout promoVariant="login" showBrand>
      {isCompleting && !error ? (
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="text-sm text-slate-500">Completing sign-in…</p>
        </div>
      ) : error ? (
        <div className="space-y-6 py-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Sign-in failed
            </h1>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700"
            >
              Back to sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Create account
            </Link>
          </div>
        </div>
      ) : null}
    </AuthSplitLayout>
  );
}
