'use client';

import { Suspense } from 'react';
import { TenantPortalLoginPage } from '../../../components/tenant-portal/portal-login';

export default function PortalLoginRoute() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </main>
      }
    >
      <TenantPortalLoginPage />
    </Suspense>
  );
}
