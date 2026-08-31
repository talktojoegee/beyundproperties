'use client';

import { cn } from '@saas/ui';
import { useCallback, useEffect, useState } from 'react';
import {
  AUTH_PROMO_INTERVAL_MS,
  type AuthPromoSlide,
} from './auth-promo-slides';

export function AuthPromoCarousel({ slides }: { slides: AuthPromoSlide[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = useCallback(
    (index: number) => {
      if (!slides.length) return;
      const next = ((index % slides.length) + slides.length) % slides.length;
      setActiveIndex(next);
    },
    [slides.length],
  );

  useEffect(() => {
    if (paused || slides.length <= 1) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, AUTH_PROMO_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const slide = slides[activeIndex];
  if (!slide) {
    return null;
  }

  return (
    <div
      className="flex h-full flex-1 flex-col"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <div className="relative z-10 min-h-[140px] max-w-md">
        <div key={slide.id} className="auth-promo-slide-enter">
          <h2 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
            {slide.title}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/85 sm:text-base">
            {slide.description}
          </p>
        </div>
      </div>

      <div
        key={`${slide.id}-preview`}
        className="relative z-10 mt-auto flex flex-1 flex-col justify-end pt-8 auth-promo-slide-enter"
      >
        {slide.preview}
      </div>

      <div className="relative z-10 mt-8 flex justify-center gap-2">
        {slides.map((item, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={`Show slide ${index + 1}: ${item.title}`}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => goTo(index)}
              className={cn(
                'h-1 rounded-full transition-all duration-300',
                isActive ? 'w-6 bg-white' : 'w-3 bg-white/40 hover:bg-white/60',
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
