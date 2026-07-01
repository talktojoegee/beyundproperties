import { ReactNode } from 'react';
import { AppLogo } from './app-logo';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-orange-50 px-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {children}
    </main>
  );
}

export function AuthRedirecting() {
  return (
    <AuthShell>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="font-semibold text-slate-900 dark:text-slate-100">
          Signing you in
        </p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Taking you to your workspace...
        </p>
      </div>
    </AuthShell>
  );
}

export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="w-full max-w-md">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex justify-center">
          <AppLogo href="/" variant="login" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {children}
      </div>

      {footer && <div className="mt-6 text-center text-sm">{footer}</div>}
    </div>
  );
}
