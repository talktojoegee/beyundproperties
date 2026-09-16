import Link from 'next/link';
import { Button } from '@saas/ui';

export default function NotFound() {
  return (
    <main className="auth-page flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-brand-50 via-white to-orange-50 px-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <p className="text-8xl font-bold text-brand-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        The page you are looking for does not exist.
      </p>
      <Link href="/dashboard" className="mt-6">
        <Button className="auth-submit">Go to dashboard</Button>
      </Link>
    </main>
  );
}
