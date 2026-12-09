'use client';

import { navigateAfterAuth, useAuth } from '@saas/web-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { HomeView } from './home-view';

export function DeskHome({
  currencyCode,
  priceOverrides,
}: {
  currencyCode?: string;
  priceOverrides?: Array<{
    slug: string;
    price: number;
    isCore?: boolean;
    name?: string;
  }>;
}) {
  const router = useRouter();
  const { hydrated, isAuthenticated } = useAuth();

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      navigateAfterAuth(router);
    }
  }, [hydrated, isAuthenticated, router]);

  if (hydrated && isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surround">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange border-t-transparent" />
      </div>
    );
  }

  return (
    <HomeView currencyCode={currencyCode} priceOverrides={priceOverrides} />
  );
}
