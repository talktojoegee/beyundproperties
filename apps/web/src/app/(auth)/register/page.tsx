'use client';

import {
  register as registerUser,
  navigateAfterAuth,
  useAuth,
} from '@saas/web-auth';
import { ApiError } from '@saas/api-client';
import {
  DEFAULT_TENANT_INDUSTRY_ID,
  NIGERIA_INDUSTRIES,
} from '@saas/constants';
import {
  RegisterFormInput,
  buildRegisterInput,
  registerFormSchema,
} from '@saas/validation';
import { Button, Input, SearchableSelect } from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  AuthEyeIcon,
  AuthEyeOffIcon,
} from '../../../components/auth/auth-icons';
import { AuthSocialButtons } from '../../../components/auth/auth-social-buttons';
import { AuthSplitLayout } from '../../../components/auth/auth-split-layout';
import { authFieldClassName } from '../../../components/auth/auth-shared';
import { WorkspaceUrlPreview } from '../../../components/auth/workspace-url-preview';

export default function RegisterPage() {
  const router = useRouter();
  const { isAuthenticated, hydrated } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  const industryOptions = useMemo(
    () =>
      NIGERIA_INDUSTRIES.map((industry) => ({
        value: industry.id,
        label: industry.name,
      })),
    [],
  );

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormInput>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      tenantSlug: '',
      industryId: DEFAULT_TENANT_INDUSTRY_ID,
    },
  });

  const tenantName = watch('tenantName');
  const tenantSlug = watch('tenantSlug');

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      setIsRedirecting(true);
      navigateAfterAuth(router);
    }
  }, [hydrated, isAuthenticated, router]);

  async function onSubmit(data: RegisterFormInput) {
    setError(null);
    try {
      await registerUser(buildRegisterInput(data));
      setIsRedirecting(true);
      navigateAfterAuth(router);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Registration failed. Try again.';
      setError(message);
    }
  }

  const busy = isSubmitting || isRedirecting;

  if (isRedirecting) {
    return (
      <main className="auth-page flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </main>
    );
  }

  return (
    <AuthSplitLayout promoVariant="register">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Sign Up
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Create your property workspace and start managing your portfolio
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="firstName"
            label="First name"
            placeholder="Jane"
            disabled={busy}
            error={errors.firstName?.message}
            className={authFieldClassName}
            {...register('firstName')}
          />
          <Input
            id="lastName"
            label="Last name"
            placeholder="Doe"
            disabled={busy}
            error={errors.lastName?.message}
            className={authFieldClassName}
            {...register('lastName')}
          />
        </div>

        <Input
          id="email"
          label="Email"
          type="email"
          placeholder="Enter your email"
          disabled={busy}
          error={errors.email?.message}
          className={authFieldClassName}
          {...register('email')}
        />

        <Input
          id="password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          placeholder="At least 8 characters"
          disabled={busy}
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

        <Input
          id="tenantName"
          label="Company name"
          placeholder="e.g. Lekki Homes Ltd"
          disabled={busy}
          error={errors.tenantName?.message}
          className={authFieldClassName}
          {...register('tenantName')}
        />

        <div className="space-y-1.5">
          <Controller
            name="industryId"
            control={control}
            render={({ field }) => (
              <SearchableSelect
                id="industryId"
                name="industryId"
                label="Industry"
                value={field.value}
                onChange={field.onChange}
                options={industryOptions}
                placeholder="Select industry"
                searchPlaceholder="Search industries…"
                emptyMessage="No industries match your search"
                disabled={busy}
              />
            )}
          />
          {errors.industryId?.message ? (
            <p className="text-xs text-rose-600 dark:text-rose-400">
              {errors.industryId.message}
            </p>
          ) : (
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Defaults to real estate — change if your firm spans other sectors.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Input
            id="tenantSlug"
            label="Workspace slug"
            placeholder="acme-properties"
            disabled={busy}
            error={errors.tenantSlug?.message}
            className={authFieldClassName}
            {...register('tenantSlug')}
          />
          <WorkspaceUrlPreview
            slug={tenantSlug ?? ''}
            organizationName={tenantName ?? ''}
          />
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Optional. Leave blank to generate from your company name.
          </p>
        </div>

        {error ? (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            <p>{error}</p>
            {error.toLowerCase().includes('already registered') ? (
              <Link
                href="/login"
                className="mt-2 inline-block font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
              >
                Go to sign in →
              </Link>
            ) : null}
          </div>
        ) : null}

        <Button
          type="submit"
          className="auth-submit h-11 w-full rounded-lg bg-brand-600 shadow-none hover:bg-brand-700"
          loading={busy}
        >
          Create account
        </Button>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200 dark:border-slate-700" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-3 text-slate-400 dark:bg-slate-900 dark:text-slate-500">
              or
            </span>
          </div>
        </div>

        <AuthSocialButtons mode="signup" />
      </form>

      <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
        >
          Sign in
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
