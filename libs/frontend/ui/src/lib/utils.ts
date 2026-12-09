import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Keep portaled menus inside the desk so they inherit its light theme. */
export function overlayHost(trigger: HTMLElement | null) {
  return (
    (trigger?.closest('.tenant-desk, .desk-site') as HTMLElement | null) ??
    document.body
  );
}

export function formatDate(
  value: string | Date | null | undefined,
  includeTime = false,
) {
  if (!value) return '—';
  const opts: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  };
  if (includeTime) {
    opts.hour = '2-digit';
    opts.minute = '2-digit';
  }
  return new Date(value).toLocaleDateString('en-NG', opts);
}

/** Tailwind classes that scale figure text down as strings grow (currency, counts). */
export function responsiveFigureClass(
  value: string | number,
  variant: 'stat' | 'donut' | 'compact' | 'colorStat' = 'stat',
): string {
  const len = String(value).length;
  if (variant === 'donut') {
    if (len > 16) return 'text-[8px] leading-none';
    if (len > 13) return 'text-[9px] leading-none';
    if (len > 10) return 'text-[10px] leading-tight';
    if (len > 7) return 'text-xs leading-tight';
    return 'text-sm leading-tight';
  }
  if (variant === 'compact') {
    if (len > 14) return 'text-sm';
    if (len > 11) return 'text-base';
    if (len > 8) return 'text-lg';
    return 'text-xl';
  }
  if (variant === 'colorStat') {
    if (len > 16) return 'text-xs sm:text-sm leading-tight';
    if (len > 13) return 'text-sm sm:text-base leading-tight';
    if (len > 10) return 'text-base sm:text-lg leading-tight';
    if (len > 7) return 'text-lg sm:text-xl leading-tight';
    return 'text-xl sm:text-2xl leading-tight';
  }
  if (len > 17) return 'text-sm sm:text-base';
  if (len > 14) return 'text-base sm:text-lg';
  if (len > 11) return 'text-lg sm:text-xl';
  if (len > 8) return 'text-xl sm:text-2xl';
  return 'text-2xl sm:text-3xl';
}
