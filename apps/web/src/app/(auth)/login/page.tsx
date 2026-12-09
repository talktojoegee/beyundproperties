'use client';

import {
  login,
  navigateAfterAuth,
  useAuth,
  waitForAuthHydration,
} from '@saas/web-auth';
import { ApiError } from '@saas/api-client';
import { cn } from '@saas/ui';
import { loginSchema, LoginInput } from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import {
  AuthEyeIcon,
  AuthEyeOffIcon,
} from '../../../components/auth/auth-icons';
import { AuthSocialButtons } from '../../../components/auth/auth-social-buttons';
import { SiteFrame } from '../../../components/desk/site-frame';
import { buttonClass, controlClass } from '../../../components/desk/ui';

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

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, hydrated } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { rememberMe: false, email: '', password: '' },
  });

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      setIsRedirecting(true);
      navigateAfterAuth(router);
    }
  }, [hydrated, isAuthenticated, router]);

  useEffect(() => {
    void waitForAuthHydration();
  }, []);

  async function onSubmit(data: LoginInput) {
    setError(null);
    try {
      await login(data);
      setIsRedirecting(true);
      navigateAfterAuth(router);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Login failed. Try again.',
      );
    }
  }

  const busy = isSubmitting || isRedirecting;

  if (isRedirecting) {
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
            Property workspace
          </p>
          <h1 className="mt-4 font-serif text-4xl leading-tight text-ink md:text-5xl">
            Sign in
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Access your property workspace — listings, tenants, and rent in one
            place.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
            {error ? (
              <div className="rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
                {error}
              </div>
            ) : null}

            <Field label="Email" error={errors.email?.message}>
              <input
                type="email"
                autoComplete="email"
                placeholder="you@email.com"
                disabled={busy}
                className={controlClass}
                {...register('email')}
              />
            </Field>

            <Field label="Password" error={errors.password?.message}>
              <span className="relative block">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Password"
                  disabled={busy}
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

            <div className="flex items-center justify-between gap-3 pt-1">
              <label className="flex items-center gap-2 text-sm text-ink-soft">
                <input
                  id="rememberMe"
                  type="checkbox"
                  disabled={busy}
                  className="accent-orange"
                  {...register('rememberMe')}
                />
                Remember for 30 days
              </label>
              <Link
                href="/forgot-password"
                className="text-sm font-semibold text-orange"
              >
                Forgot password
              </Link>
            </div>

            <button
              type="submit"
              disabled={busy}
              className={buttonClass('primary', 'mt-2 w-full')}
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </button>

            <div className="flex items-center gap-3 py-1 text-xs font-medium tracking-wide text-muted">
              <span className="h-px flex-1 bg-line" />
              or
              <span className="h-px flex-1 bg-line" />
            </div>

            <AuthSocialButtons mode="signin" appearance="desk" />
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Tenant looking to pay rent or renew?{' '}
            <Link href="/portal/login" className="font-semibold text-orange">
              Open the tenant portal
            </Link>
          </p>
          <p className="mt-3 text-center text-sm text-muted">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="font-semibold text-orange">
              Sign up
            </Link>
          </p>
        </div>

        <div className="relative hidden h-[34rem] lg:block">
          <img
            src="/photos/office.jpg"
            alt="A property operations desk"
            className="h-full w-full rounded-[2rem] object-cover shadow-card"
          />
          <p className="absolute bottom-5 left-5 right-5 rounded-2xl bg-white/80 px-4 py-3 text-sm text-ink shadow-soft backdrop-blur">
            Listings, tenancy, and rent, connected for the people who run the
            portfolio.
          </p>
        </div>
      </section>
    </SiteFrame>
  );
}
