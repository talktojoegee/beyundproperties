'use client';

import { useCompleteContentCreatorOAuth } from '@saas/hooks';
import { Button, Card, CardBody } from '@saas/ui';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';
import { ContentCreatorAddonGate } from '../../../../../../components/content-creator/content-creator-addon-gate';

function OAuthCallbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const completeOAuth = useCompleteContentCreatorOAuth();
  const attempted = useRef(false);

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  useEffect(() => {
    if (attempted.current || error || !code || !state) {
      return;
    }
    attempted.current = true;
    completeOAuth.mutate(
      { code, state },
      {
        onSuccess: () => {
          router.replace('/dashboard/content-creator/social-accounts');
        },
      },
    );
  }, [code, state, error, completeOAuth, router]);

  if (error) {
    return (
      <Card>
        <CardBody className="py-12 text-center">
          <XCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h3 className="mt-4 text-lg font-semibold">Connection cancelled</h3>
          <p className="mt-2 text-sm text-slate-600">
            Authorization was cancelled or denied. Try connecting again.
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

  if (completeOAuth.isError) {
    return (
      <Card>
        <CardBody className="py-12 text-center">
          <XCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h3 className="mt-4 text-lg font-semibold">Connection failed</h3>
          <p className="mt-2 text-sm text-slate-600">
            {completeOAuth.error instanceof Error
              ? completeOAuth.error.message
              : 'Unable to complete OAuth connection.'}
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

  if (completeOAuth.isSuccess) {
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
        <p className="mt-4 text-sm text-slate-600">Completing connection…</p>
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
