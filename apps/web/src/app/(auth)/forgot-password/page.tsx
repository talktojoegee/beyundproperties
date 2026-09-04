'use client';

import { requestPasswordReset } from '@saas/web-auth';
import { ApiError } from '@saas/api-client';
import { AppLogo } from '@saas/navigation';
import { useAuthStore } from '@saas/stores';
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from '@saas/validation';
import { Button, Input } from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    useAuthStore.getState().clearSession();
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(data: ForgotPasswordInput) {
    setError(null);
    try {
      await requestPasswordReset(data);
      setSentTo(data.email);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not send a reset link. Try again.',
      );
    }
  }

  return (
    <main className="auth-page flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-orange-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <AppLogo href="/" variant="login" showName />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {sentTo ? 'Check your email' : 'Forgot password'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {sentTo
              ? 'If an account exists for that address, we sent a reset link.'
              : 'Enter your email and we will send a link to reset your password.'}
          </p>
        </div>

        {sentTo ? (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-3 rounded-xl bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                We sent instructions to{' '}
                <span className="font-medium">{sentTo}</span>. The link expires
                in 1 hour.
              </p>
            </div>
            <p className="text-sm text-slate-500">
              Did not get it? Check spam, or wait a minute and request another
              link. If you request a new link, only the most recent email will
              work — older links are invalidated.
            </p>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => setSentTo(null)}
            >
              Use a different email
            </Button>
            <Link
              href="/login"
              className="block text-center text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            {error ? (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              disabled={isSubmitting}
              error={errors.email?.message}
              {...register('email')}
            />

            <Button
              type="submit"
              className="auth-submit w-full"
              loading={isSubmitting}
            >
              Send reset link
            </Button>
          </form>
        )}

        {!sentTo ? (
          <p className="mt-6 text-center text-sm text-slate-500">
            Remembered it?{' '}
            <Link
              href="/login"
              className="font-semibold text-brand-600 hover:text-brand-700"
            >
              Sign in
            </Link>
          </p>
        ) : null}

        <p className="mt-4 text-center text-xs text-slate-400">
          Workspace Engine
        </p>
      </div>
    </main>
  );
}
