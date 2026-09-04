export const ADDON_TOUR_PENDING_SESSION_KEY = 'saas-pending-addon-tour';

export const ADDON_TOUR_COMPLETED_PREFIX = 'saas-addon-tour-completed:';

export function addonTourCompletedKey(slug: string): string {
  return `${ADDON_TOUR_COMPLETED_PREFIX}${slug}`;
}

export function queueAddonTour(slug: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  sessionStorage.setItem(ADDON_TOUR_PENDING_SESSION_KEY, slug);
}

export function getPendingAddonTour(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return sessionStorage.getItem(ADDON_TOUR_PENDING_SESSION_KEY);
}

export function clearPendingAddonTour(): void {
  if (typeof window === 'undefined') {
    return;
  }
  sessionStorage.removeItem(ADDON_TOUR_PENDING_SESSION_KEY);
}

export function hasCompletedAddonTour(slug: string): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  return localStorage.getItem(addonTourCompletedKey(slug)) === 'true';
}

export function markAddonTourCompleted(slug: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  localStorage.setItem(addonTourCompletedKey(slug), 'true');
}

export function resetAddonTourCompletion(slug: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  localStorage.removeItem(addonTourCompletedKey(slug));
}
