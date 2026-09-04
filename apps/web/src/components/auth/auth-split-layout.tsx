'use client';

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
    <main className="auth-page min-h-screen bg-slate-100">
      <div className="grid min-h-screen lg:grid-cols-2">
        <div className="flex min-h-screen flex-col bg-white lg:max-h-screen lg:overflow-hidden">
          {showBrand ? (
            <div className="sticky top-0 z-10 shrink-0 border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-sm sm:px-10 lg:px-14 xl:px-20">
              <AuthBrandLink className="mb-0" />
            </div>
          ) : null}
          <div className="flex flex-1 flex-col justify-center overflow-y-auto px-6 py-8 sm:px-10 lg:px-14 xl:px-20">
            <div className="mx-auto w-full max-w-md py-2">{children}</div>
          </div>
        </div>
        <div className="hidden bg-slate-100 lg:flex lg:max-h-screen lg:flex-col lg:overflow-hidden">
          {promo ?? <AuthPromoPanel variant={promoVariant} />}
        </div>
      </div>
    </main>
  );
}
