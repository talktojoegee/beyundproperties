'use client';

import { ThemeToggle } from '@saas/ui';
import { ReactNode } from 'react';
import { AuthBrandLink } from './auth-brand-link';
import { AuthPromoPanel } from './auth-promo-panel';
import type { AuthPromoVariant } from './auth-promo-slides';

export function AuthSplitLayout({
  children,
  promoVariant = 'login',
  promo,
  showBrand = true,
}: {
  children: ReactNode;
  promoVariant?: AuthPromoVariant;
  promo?: ReactNode;
  showBrand?: boolean;
}) {
  return (
    <main className="auth-page min-h-screen bg-slate-100 dark:bg-slate-950">
      <div className="grid min-h-screen lg:grid-cols-2">
        <div className="relative flex min-h-screen flex-col bg-white dark:bg-slate-900 lg:max-h-screen lg:overflow-hidden">
          {showBrand ? (
            <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 sm:px-10 lg:px-14 xl:px-20">
              <AuthBrandLink className="mb-0" />
              <ThemeToggle />
            </div>
          ) : (
            <div className="absolute top-4 right-4 z-10 sm:top-6 sm:right-6">
              <ThemeToggle />
            </div>
          )}
          <div className="flex flex-1 flex-col justify-center overflow-y-auto px-6 py-8 sm:px-10 lg:px-14 xl:px-20">
            <div className="mx-auto w-full max-w-md py-2">{children}</div>
          </div>
        </div>
        <div className="hidden bg-slate-100 dark:bg-slate-950 lg:flex lg:max-h-screen lg:flex-col lg:overflow-hidden">
          {promo ?? <AuthPromoPanel variant={promoVariant} />}
        </div>
      </div>
    </main>
  );
}
