'use client';

import { AuthPromoCarousel } from './auth-promo-carousel';
import type { AuthPromoVariant } from './auth-promo-slides';
import { getAuthPromoSlides } from './get-auth-promo-slides';

export function AuthPromoPanel({
  variant = 'login',
}: {
  variant?: AuthPromoVariant;
}) {
  const slides = getAuthPromoSlides(variant);

  return (
    <div className="flex h-full min-h-[320px] flex-col p-6 lg:p-8">
      <div className="relative flex h-full min-h-[520px] flex-1 flex-col overflow-hidden rounded-[2rem] bg-brand-600 px-8 py-10 text-white lg:min-h-0 lg:px-10 lg:py-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full border border-white/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute top-24 -left-20 h-72 w-72 rounded-full border border-white/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute right-8 bottom-32 h-40 w-40 rounded-full border border-white/10"
        />

        <AuthPromoCarousel slides={slides} />
      </div>
    </div>
  );
}
