'use client';

import {
  login,
  navigateAfterAuth,
  useAuth,
  waitForAuthHydration,
} from '@saas/web-auth';
import { ApiError } from '@saas/api-client';
import { AppLogo } from '@saas/navigation';
import { loginSchema, LoginInput } from '@saas/validation';
import { Button, Checkbox, Input } from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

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
      <main className="auth-page flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-orange-50 px-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </main>
    );
  }

  return (
    <main className="auth-page flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-orange-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <AppLogo href="/" variant="login" showName />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to your property management workspace
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            disabled={busy}
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            disabled={busy}
            error={errors.password?.message}
            suffix={
              <button
                type="button"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                className="rounded p-0.5 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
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
              <label htmlFor="rememberMe" className="text-sm text-slate-600">
                Remember me
              </label>
            </div>
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className="auth-submit w-full" loading={busy}>
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          New here?{' '}
          <Link
            href="/register"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Create account
          </Link>
        </p>

        <p className="mt-4 text-center text-xs text-slate-400">
          SaaS Properties
        </p>
      </div>
    </main>
  );
}
