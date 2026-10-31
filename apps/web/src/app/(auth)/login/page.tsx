'use client';

import {
  login,
  navigateAfterAuth,
  useAuth,
  waitForAuthHydration,
} from '@saas/web-auth';
import { ApiError } from '@saas/api-client';
import { loginSchema, LoginInput } from '@saas/validation';
import { Button, Checkbox, Input } from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  AuthEyeIcon,
  AuthEyeOffIcon,
} from '../../../components/auth/auth-icons';
import { AuthSocialButtons } from '../../../components/auth/auth-social-buttons';
import { AuthSplitLayout } from '../../../components/auth/auth-split-layout';
import { authFieldClassName } from '../../../components/auth/auth-shared';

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
      <main className="auth-page flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </main>
    );
  }

  return (
    <AuthSplitLayout promoVariant="login">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Sign In
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Welcome back! Please enter your details
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {error ? (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        ) : null}

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          disabled={busy}
          error={errors.email?.message}
          className={authFieldClassName}
          {...register('email')}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="Enter your password"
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

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Checkbox
              id="rememberMe"
              disabled={busy}
              {...register('rememberMe')}
            />
            <label
              htmlFor="rememberMe"
              className="text-sm text-slate-600 dark:text-slate-300"
            >
              Remember for 30 days
            </label>
          </div>
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
          >
            Forgot password
          </Link>
        </div>

        <Button
          type="submit"
          className="auth-submit h-11 w-full rounded-lg bg-brand-600 shadow-none hover:bg-brand-700"
          loading={busy}
        >
          Sign in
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

        <AuthSocialButtons mode="signin" />
      </form>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Tenant looking to pay rent or renew?{' '}
        <Link
          href="/portal/login"
          className="font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
        >
          Open the tenant portal
        </Link>
      </p>

      <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
        Don&apos;t have an account?{' '}
        <Link
          href="/register"
          className="font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
        >
          Sign up
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
