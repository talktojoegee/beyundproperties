'use client';

import {
  loginResidentPortal,
  useResidentPortalSession,
} from '../../lib/tenant-portal';
import { ApiError } from '@saas/api-client';
import { cn } from '@saas/ui';
import {
  tenantPortalLoginSchema,
  TenantPortalLoginInput,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { AuthEyeIcon, AuthEyeOffIcon } from '../auth/auth-icons';
import { SiteFrame } from '../desk/site-frame';
import { buttonClass, controlClass } from '../desk/ui';

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs text-orange-deep">{error}</span>
      ) : null}
    </label>
  );
}

export function TenantPortalLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const expired = searchParams.get('expired') === '1';
  const { hydrated, isAuthenticated } = useResidentPortalSession();
  const [error, setError] = useState<string | null>(
    expired ? 'Your session ended. Sign in again to continue.' : null,
  );
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TenantPortalLoginInput>({
    resolver: zodResolver(tenantPortalLoginSchema),
    defaultValues: {
      tenantId: '',
      password: '',
    },
  });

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
      <main className="desk-site flex min-h-screen items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-orange border-t-transparent" />
      </main>
    );
  }

  return (
    <SiteFrame>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 md:px-8 md:py-16 lg:grid-cols-[minmax(0,28rem)_1fr]">
        <div className="desk-card rise rounded-[1.75rem] p-6 sm:p-8">
          <p className="inline-flex rounded-full bg-orange-soft px-3 py-1 text-xs font-semibold text-orange-deep">
            Resident desk
          </p>
          <h1 className="mt-4 font-serif text-4xl leading-tight text-ink md:text-5xl">
            Sign in to your tenancy
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Use the tenant ID on your tenancy record. Your property manager
            issues the first password.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
            {error ? (
              <div className="rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
                {error}
              </div>
            ) : null}

            <Field label="Tenant ID" error={errors.tenantId?.message}>
              <input
                autoComplete="username"
                placeholder="TN-100001"
                className={cn(controlClass, 'uppercase')}
                {...register('tenantId')}
              />
            </Field>
            <Field label="Password" error={errors.password?.message}>
              <span className="relative block">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Password"
                  className={cn(controlClass, 'pr-12')}
                  {...register('password')}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-muted hover:text-ink"
                >
                  {showPassword ? (
                    <AuthEyeOffIcon className="size-[18px]" />
                  ) : (
                    <AuthEyeIcon className="size-[18px]" />
                  )}
                </button>
              </span>
            </Field>

            <button
              type="submit"
              disabled={isSubmitting}
              className={buttonClass('primary', 'mt-2 w-full')}
            >
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Property staff?{' '}
            <Link href="/login" className="font-semibold text-orange">
              Sign in to your account
            </Link>
          </p>
        </div>

        <div className="relative hidden h-[34rem] lg:block">
          <img
            src="/photos/airy.jpg"
            alt="A sunlit home in the portfolio"
            className="h-full w-full rounded-[2rem] object-cover shadow-card"
          />
          <p className="absolute bottom-5 left-5 right-5 rounded-2xl bg-white/80 px-4 py-3 text-sm text-ink shadow-soft backdrop-blur">
            Pay rent, renew a lease, and request a repair from the same desk.
          </p>
        </div>
      </section>
    </SiteFrame>
  );
}
