'use client';

import {
  loginResidentPortal,
  useResidentPortalSession,
} from '../../lib/tenant-portal';
import { ApiError } from '@saas/api-client';
import {
  tenantPortalLoginSchema,
  TenantPortalLoginInput,
} from '@saas/validation';
import { Button, Input } from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AuthEyeIcon, AuthEyeOffIcon } from '../auth/auth-icons';
import { AuthSplitLayout } from '../auth/auth-split-layout';
import { authFieldClassName } from '../auth/auth-shared';

export function TenantPortalLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const companyFromUrl =
    searchParams.get('company') ?? searchParams.get('workspace') ?? '';
  const expired = searchParams.get('expired') === '1';
  const { hydrated, isAuthenticated } = useResidentPortalSession();
  const [error, setError] = useState<string | null>(
    expired ? 'Your session ended. Sign in again to continue.' : null,
  );
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TenantPortalLoginInput>({
    resolver: zodResolver(tenantPortalLoginSchema),
    defaultValues: {
      workspaceSlug: companyFromUrl,
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    if (companyFromUrl) {
      setValue('workspaceSlug', companyFromUrl);
    }
  }, [companyFromUrl, setValue]);

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      router.replace('/portal');
    }
  }, [hydrated, isAuthenticated, router]);

  async function onSubmit(data: TenantPortalLoginInput) {
    setError(null);
    try {
      await loginResidentPortal(data);
      router.replace('/portal');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not sign in. Check your details and try again.',
      );
    }
  }

  if (hydrated && isAuthenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </main>
    );
  }

  return (
    <AuthSplitLayout promoVariant="login">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
          Tenant portal
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Sign in to your tenancy
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Use your company and the email on your tenancy record. Your property
          manager issues the first password.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {error ? (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        ) : null}

        <Input
          label="Company"
          placeholder="your-company"
          autoComplete="organization"
          error={errors.workspaceSlug?.message}
          className={authFieldClassName}
          {...register('workspaceSlug')}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@email.com"
          error={errors.email?.message}
          className={authFieldClassName}
          {...register('email')}
        />
        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          error={errors.password?.message}
          className={authFieldClassName}
          suffix={
            <button
              type="button"
              tabIndex={-1}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((value) => !value)}
              className="rounded p-0.5 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:text-slate-200"
            >
              {showPassword ? (
                <AuthEyeOffIcon className="h-[18px] w-[18px]" />
              ) : (
                <AuthEyeIcon className="h-[18px] w-[18px]" />
              )}
            </button>
          }
          {...register('password')}
        />

        <Button
          type="submit"
          className="auth-submit h-11 w-full rounded-lg bg-brand-600 shadow-none hover:bg-brand-700"
          loading={isSubmitting}
        >
          Sign in
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
        Property staff?{' '}
        <Link
          href="/login"
          className="font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
        >
          Sign in to your account
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
