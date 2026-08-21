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
import { AppLogo } from '@saas/navigation';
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
import { WorkspaceUrlPreview } from '../../../components/auth/workspace-url-preview';

export default function RegisterPage() {
  const router = useRouter();
  const { isAuthenticated, hydrated } = useAuth();
  const [error, setError] = useState<string | null>(null);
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
      <main className="auth-page flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-orange-50 px-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </main>
    );
  }

  return (
    <main className="auth-page flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-orange-50 px-4">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <AppLogo href="/" variant="login" showName />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Create account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Build a workspace your way. Extend what fuels progress — stay
            flexible as you grow.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="firstName"
              label="First name"
              placeholder="Jane"
              disabled={busy}
              error={errors.firstName?.message}
              {...register('firstName')}
            />
            <Input
              id="lastName"
              label="Last name"
              placeholder="Doe"
              disabled={busy}
              error={errors.lastName?.message}
              {...register('lastName')}
            />
          </div>

          <Input
            id="email"
            label="Email"
            type="email"
            placeholder="you@company.com"
            disabled={busy}
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            id="password"
            label="Password"
            type="password"
            placeholder="At least 8 characters"
            disabled={busy}
            error={errors.password?.message}
            {...register('password')}
          />

          <Input
            id="tenantName"
            label="Organization name"
            placeholder="Acme Property Group"
            disabled={busy}
            error={errors.tenantName?.message}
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
              <p className="text-xs text-rose-600">
                {errors.industryId.message}
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Choose the sector that best describes your organization.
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
              {...register('tenantSlug')}
            />
            <WorkspaceUrlPreview
              slug={tenantSlug ?? ''}
              organizationName={tenantName ?? ''}
            />
            <p className="text-xs text-slate-400">
              Optional. Leave blank to generate from your organization name.
            </p>
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              <p>{error}</p>
              {error.toLowerCase().includes('already registered') && (
                <Link
                  href="/login"
                  className="mt-2 inline-block font-medium text-brand-600 hover:text-brand-700"
                >
                  Go to sign in →
                </Link>
              )}
            </div>
          )}

          <Button type="submit" className="auth-submit w-full" loading={busy}>
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Sign in
          </Link>
        </p>

        <p className="mt-4 text-center text-xs text-slate-400">
          SaaS Properties
        </p>
      </div>
    </main>
  );
}
