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
import { cn, SearchableSelect } from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  AuthEyeIcon,
  AuthEyeOffIcon,
} from '../../../components/auth/auth-icons';
import { WorkspaceUrlPreview } from '../../../components/auth/workspace-url-preview';
import { SiteFrame } from '../../../components/desk/site-frame';
import { buttonClass, controlClass } from '../../../components/desk/ui';
import { TurnstileWidget } from '../../../components/marketing/turnstile-widget';
import { publicApiRequest } from '../../../lib/public-api';

type RegisterConfig = {
  turnstileSiteKey: string | null;
  captchaRequired: boolean;
};

function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs text-orange-deep">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { isAuthenticated, hydrated } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const formStartedAt = useRef(Date.now());
  const [honeypot, setHoneypot] = useState('');
  const [registerConfig, setRegisterConfig] = useState<RegisterConfig | null>(
    null,
  );
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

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
  const captchaRequired = registerConfig?.captchaRequired === true;

  useEffect(() => {
    void publicApiRequest<RegisterConfig>('/auth/register-config')
      .then(setRegisterConfig)
      .catch(() =>
        setRegisterConfig({ turnstileSiteKey: null, captchaRequired: false }),
      );
  }, []);

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      setIsRedirecting(true);
      navigateAfterAuth(router);
    }
  }, [hydrated, isAuthenticated, router]);

  async function onSubmit(data: RegisterFormInput) {
    setError(null);

    if (captchaRequired && !turnstileToken) {
      setError('Complete the security check before creating your account.');
      return;
    }

    try {
      await registerUser({
        ...buildRegisterInput(data),
        website: honeypot,
        startedAt: formStartedAt.current,
        turnstileToken: turnstileToken ?? undefined,
      });
      setIsRedirecting(true);
      navigateAfterAuth(router);
    } catch (err) {
      setTurnstileToken(null);
      setTurnstileResetKey((value) => value + 1);
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Registration failed. Try again.';
      setError(message);
    }
  }

  const submitBlocked = captchaRequired && !turnstileToken;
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
      <section className="mx-auto grid max-w-6xl items-start gap-10 px-5 py-12 md:px-8 md:py-16 lg:grid-cols-[minmax(0,28rem)_1fr]">
        <div className="desk-card rise rounded-[1.75rem] p-6 sm:p-8">
          <p className="inline-flex rounded-full bg-gold px-3 py-1 text-xs font-semibold text-white">
            Property workspace
          </p>
          <h1 className="mt-4 font-serif text-4xl leading-tight text-ink md:text-5xl">
            Create your workspace
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Set up listings, tenancy, and rent collection — add modules when you
            need them.
          </p>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="relative mt-8 space-y-4"
          >
            <label className="sr-only" aria-hidden>
              Leave blank
              <input
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
                className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
              />
            </label>

            {error ? (
              <div className="rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
                <p>{error}</p>
                {error.toLowerCase().includes('already registered') ? (
                  <Link
                    href="/login"
                    className="mt-2 inline-block font-semibold text-orange"
                  >
                    Go to sign in →
                  </Link>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name" error={errors.firstName?.message}>
                <input
                  id="firstName"
                  placeholder="Jane"
                  disabled={busy}
                  className={controlClass}
                  {...register('firstName')}
                />
              </Field>
              <Field label="Last name" error={errors.lastName?.message}>
                <input
                  id="lastName"
                  placeholder="Doe"
                  disabled={busy}
                  className={controlClass}
                  {...register('lastName')}
                />
              </Field>
            </div>

            <Field label="Email" error={errors.email?.message}>
              <input
                id="email"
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
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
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

            <Field label="Company name" error={errors.tenantName?.message}>
              <input
                id="tenantName"
                placeholder="e.g. Lekki Homes Ltd"
                disabled={busy}
                className={controlClass}
                {...register('tenantName')}
              />
            </Field>

            <Field
              label="Industry"
              error={errors.industryId?.message}
              hint="Defaults to real estate — change if your firm spans other sectors."
            >
              <Controller
                name="industryId"
                control={control}
                render={({ field }) => (
                  <SearchableSelect
                    appearance="desk"
                    value={field.value}
                    onChange={field.onChange}
                    options={industryOptions}
                    disabled={busy}
                    placeholder="Select industry"
                    searchPlaceholder="Search industries…"
                    emptyMessage="No industries match your search"
                    ariaLabel="Industry"
                  />
                )}
              />
            </Field>

            <Field
              label="Workspace slug"
              error={errors.tenantSlug?.message}
              hint="Optional. Leave blank to generate from your company name."
            >
              <input
                id="tenantSlug"
                placeholder="acme-properties"
                disabled={busy}
                className={controlClass}
                {...register('tenantSlug')}
              />
              <WorkspaceUrlPreview
                slug={tenantSlug ?? ''}
                organizationName={tenantName ?? ''}
              />
            </Field>

            {registerConfig?.turnstileSiteKey ? (
              <TurnstileWidget
                key={turnstileResetKey}
                siteKey={registerConfig.turnstileSiteKey}
                onToken={setTurnstileToken}
                onExpire={() => setTurnstileToken(null)}
              />
            ) : null}

            <button
              type="submit"
              disabled={busy || submitBlocked}
              className={buttonClass('primary', 'mt-2 w-full')}
            >
              {busy ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-orange">
              Sign in
            </Link>
          </p>
        </div>

        <div className="relative hidden h-[38rem] lg:block">
          <img
            src="/photos/living-beige.jpg"
            alt="A property portfolio ready to manage"
            className="h-full w-full rounded-[2rem] object-cover shadow-card"
          />
          <p className="absolute bottom-5 left-5 right-5 rounded-2xl bg-white/80 px-4 py-3 text-sm text-ink shadow-soft backdrop-blur">
            Start with core property tools, then switch on listings, CRM, or AI
            when your team is ready.
          </p>
        </div>
      </section>
    </SiteFrame>
  );
}
