'use client';

import { resetPassword } from '@saas/web-auth';
import { ApiError } from '@saas/api-client';
import { AppLogo } from '@saas/navigation';
import {
  resetPasswordFormSchema,
  type ResetPasswordFormInput,
} from '@saas/validation';
import { Button, Input, ThemeToggle } from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '@saas/stores';

function PasswordToggle({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={visible ? 'Hide password' : 'Show password'}
      onClick={onToggle}
      className="rounded p-0.5 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500"
    >
      {visible ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  );
}

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    useAuthStore.getState().clearSession();
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  async function onSubmit(data: ResetPasswordFormInput) {
    setError(null);
    try {
      await resetPassword({ token, password: data.password });
      setDone(true);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not reset your password. Request a new link and try again.';
      const normalized = message.toLowerCase();
      if (
        normalized.includes('invalid') ||
        normalized.includes('expired') ||
        normalized.includes('reset token')
      ) {
        setError(
          'This reset link is invalid or has already been used. Request a new link and open the latest email we send you.',
        );
      } else {
        setError(message);
      }
    }
  }

  if (!token) {
    return (
      <AuthPage
        title="Reset link missing"
        description="This page needs a valid reset link from your email."
      >
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Request a new password reset and use the link we send you. Links
            expire after 1 hour.
          </p>
          <Button
            type="button"
            className="auth-submit w-full"
            onClick={() => router.push('/forgot-password')}
          >
            Request a new link
          </Button>
        </div>
      </AuthPage>
    );
  }

  if (done) {
    return (
      <AuthPage
        title="Password updated"
        description="You can now sign in with your new password."
      >
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <p className="rounded-xl bg-emerald-50 px-3 py-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            Your password was reset successfully. Any other signed-in sessions
            have been signed out.
          </p>
          <Button
            type="button"
            className="auth-submit w-full"
            onClick={() => router.push('/login')}
          >
            Sign in
          </Button>
        </div>
      </AuthPage>
    );
  }

  return (
    <AuthPage
      title="Set a new password"
      description="Choose a strong password for your workspace account."
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900"
      >
        {error ? (
          <div className="space-y-3">
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
            <Link
              href="/forgot-password"
              className="block text-center text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              Request a new reset link
            </Link>
          </div>
        ) : null}

        <Input
          label="New password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="At least 8 characters with upper, lower, and number"
          disabled={isSubmitting}
          error={errors.password?.message}
          suffix={
            <PasswordToggle
              visible={showPassword}
              onToggle={() => setShowPassword((value) => !value)}
            />
          }
          {...register('password')}
        />

        <Input
          label="Confirm password"
          type={showConfirm ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          disabled={isSubmitting}
          error={errors.confirmPassword?.message}
          suffix={
            <PasswordToggle
              visible={showConfirm}
              onToggle={() => setShowConfirm((value) => !value)}
            />
          }
          {...register('confirmPassword')}
        />

        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Use at least 8 characters, including an uppercase letter, a lowercase
          letter, and a number.
        </p>

        <Button
          type="submit"
          className="auth-submit w-full"
          loading={isSubmitting}
        >
          Update password
        </Button>
      </form>
    </AuthPage>
  );
}

function AuthPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="auth-page relative flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-orange-50 px-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="absolute top-4 right-4 z-10 sm:top-6 sm:right-6">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <AppLogo href="/" variant="login" showName />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
        {children}
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          <Link
            href="/login"
            className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
          >
            Back to sign in
          </Link>
        </p>
        <p className="mt-4 text-center text-xs text-slate-400 dark:text-slate-500">
          Workspace Engine
        </p>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="auth-page flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-orange-50 px-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
