'use client';

import { initAuthLifecycle } from '@saas/web-auth';
import { AppProgress } from '@saas/navigation';
import { AlertProvider, CurrencyProvider, ThemeProvider } from '@saas/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, Suspense, useEffect, useState } from 'react';
import { PostHogProvider } from './posthog-provider';

async function loadPlatformCurrency(): Promise<string> {
  const base = process.env['NEXT_PUBLIC_API_URL'] ?? '/api/v1';
  try {
    const response = await fetch(
      `${base.replace(/\/$/, '')}/platform/settings`,
      {
        cache: 'no-store',
      },
    );
    if (!response.ok) {
      return 'NGN';
    }
    const payload = (await response.json()) as {
      data?: { defaultCurrency?: string };
      defaultCurrency?: string;
    };
    return payload.data?.defaultCurrency ?? payload.defaultCurrency ?? 'NGN';
  } catch {
    return 'NGN';
  }
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  const [currency, setCurrency] = useState('NGN');

  useEffect(() => {
    initAuthLifecycle();
    void loadPlatformCurrency().then(setCurrency);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <CurrencyProvider currency={currency}>
          <AlertProvider>
            <PostHogProvider>
              <Suspense fallback={null}>
                <AppProgress />
              </Suspense>
              {children}
            </PostHogProvider>
          </AlertProvider>
        </CurrencyProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
