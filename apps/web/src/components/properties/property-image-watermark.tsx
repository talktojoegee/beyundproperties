'use client';

import { useTenantSettings } from '@saas/hooks';
import { cn } from '@saas/ui';
import { resolveApiAssetUrl } from '../../lib/property-utils';

export function PropertyImageWatermark({
  logoUrl,
  name,
  className,
  size = 'md',
}: {
  logoUrl?: string | null;
  name?: string | null;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const { data: tenantSettings } = useTenantSettings();
  const brandingLogo = tenantSettings?.branding?.logoUrl?.trim();
  const resolvedLogo = (logoUrl?.trim() || brandingLogo) ?? '';
  const src = resolvedLogo ? resolveApiAssetUrl(resolvedLogo) : null;
  const businessName = (
    name?.trim() ||
    tenantSettings?.name?.trim() ||
    tenantSettings?.profile?.legalName?.trim() ||
    ''
  ).trim();
  const compact = size === 'sm';

  if (!src && !businessName) {
    return null;
  }

  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none absolute bottom-2.5 right-2.5 z-[2]',
        src ? 'max-w-[42%]' : 'max-w-[75%]',
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-xl bg-white/80 shadow-lg shadow-black/25 ring-1 ring-black/5 backdrop-blur-md dark:bg-slate-950/70',
          compact ? 'px-1.5 py-1' : 'px-2.5 py-1.5',
        )}
      >
        {src ? (
          <img
            src={src}
            alt=""
            className={cn(
              'w-auto object-contain',
              compact ? 'h-6 max-w-[7rem]' : 'h-9 max-w-[9rem]',
            )}
          />
        ) : (
          <span
            className={cn(
              'block max-w-full truncate font-semibold tracking-wide text-slate-800 dark:text-slate-100',
              compact ? 'text-[10px] leading-4' : 'text-xs leading-5',
            )}
          >
            {businessName}
          </span>
        )}
      </div>
    </div>
  );
}
