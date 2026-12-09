'use client';

import { Suspense } from 'react';
import { TenantPortalLoginPage } from '../../../components/tenant-portal/portal-login';

export default function PortalLoginRoute() {
  return (
    <Suspense
      fallback={
        <main className="desk-site flex min-h-screen items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-2 border-orange border-t-transparent" />
        </main>
      }
    >
      <TenantPortalLoginPage />
    </Suspense>
  );
}
