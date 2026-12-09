'use client';

import type { PropertyImageDto } from '@saas/types';
import { cn } from '@saas/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { resolveApiAssetUrl } from '../../lib/property-utils';
import { PropertyImageWatermark } from './property-image-watermark';

const AUTO_PLAY_MS = 4500;

export function PropertyImageCarousel({
  images,
  className,
  logoUrl,
  name,
  variant = 'card',
}: {
  images: PropertyImageDto[];
  className?: string;
  logoUrl?: string | null;
  name?: string | null;
  variant?: 'card' | 'hero';
}) {
  const isHero = variant === 'hero';
  const [index, setIndex] = useState(0);
  const count = images.length;

  const goTo = useCallback(
    (next: number) => {
      if (count === 0) {
        return;
      }
      setIndex((next + count) % count);
    },
    [count],
  );

  const goNext = useCallback(() => goTo(index + 1), [goTo, index]);
  const goPrev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    if (count <= 1) {
      return;
    }
    const timer = window.setInterval(goNext, AUTO_PLAY_MS);
    return () => window.clearInterval(timer);
  }, [count, goNext, index]);

  if (count === 0) {
    return (
      <div
        className={cn(
          'flex aspect-[4/3] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40',
          className,
        )}
      >
        No images uploaded yet.
      </div>
    );
  }

  return (
    <div
      className={cn(
        'group relative overflow-hidden',
        !isHero && 'rounded-2xl',
        className,
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden bg-slate-100 dark:bg-slate-900',
          isHero
            ? 'h-full min-h-[14rem]'
            : 'aspect-[4/3] border border-white/50 shadow-lg shadow-slate-900/10 dark:border-white/10',
        )}
      >
        {images.map((image, imageIndex) => (
          <div
            key={image.id}
            className={cn(
              'absolute inset-0 transition-opacity duration-700 ease-in-out',
              imageIndex === index
                ? 'opacity-100'
                : 'pointer-events-none opacity-0',
            )}
          >
            <Image
              src={resolveApiAssetUrl(image.url)}
              alt={`Property image ${imageIndex + 1}`}
              fill
              unoptimized
              className="object-cover"
              priority={imageIndex === 0}
            />
          </div>
        ))}

        <PropertyImageWatermark logoUrl={logoUrl} name={name} />

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={goPrev}
              className="absolute left-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/35 text-white opacity-0 backdrop-blur-sm transition hover:bg-black/50 group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={goNext}
              className="absolute right-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/35 text-white opacity-0 backdrop-blur-sm transition hover:bg-black/50 group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
              {images.map((image, dotIndex) => (
                <button
                  key={image.id}
                  type="button"
                  aria-label={`Go to image ${dotIndex + 1}`}
                  onClick={() => goTo(dotIndex)}
                  className={cn(
                    'h-1.5 cursor-pointer rounded-full transition-all',
                    dotIndex === index
                      ? 'w-5 bg-white'
                      : 'w-1.5 bg-white/50 hover:bg-white/80',
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
