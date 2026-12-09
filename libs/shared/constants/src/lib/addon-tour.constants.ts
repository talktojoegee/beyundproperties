import {
  ADDON_ACTIVATED_SIDEBAR_ITEM_IDS,
  type AddonSlug,
} from './addon.constants';

export const ADDON_TOUR_PENDING_SESSION_KEY = 'saas-pending-addon-tour';

export const ADDON_SIDEBAR_EXPAND_SESSION_KEY = 'saas-sidebar-expand-items';

export const ADDON_TOUR_COMPLETED_PREFIX = 'saas-addon-tour-completed:';

export function addonTourCompletedKey(slug: string): string {
  return `${ADDON_TOUR_COMPLETED_PREFIX}${slug}`;
}

function queueSidebarExpandForAddon(slug: string): void {
  const navItemId = ADDON_ACTIVATED_SIDEBAR_ITEM_IDS[slug as AddonSlug];
  if (!navItemId) {
    return;
  }

  let items: string[] = [];
  try {
    const raw = sessionStorage.getItem(ADDON_SIDEBAR_EXPAND_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        items = parsed.filter(
          (value): value is string => typeof value === 'string',
        );
      }
    }
  } catch {
    items = [];
  }

  if (!items.includes(navItemId)) {
    items.push(navItemId);
  }
  sessionStorage.setItem(
    ADDON_SIDEBAR_EXPAND_SESSION_KEY,
    JSON.stringify(items),
  );
}

export function consumeSidebarExpandItems(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }

  let items: string[] = [];
  try {
    const raw = sessionStorage.getItem(ADDON_SIDEBAR_EXPAND_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        items = parsed.filter(
          (value): value is string => typeof value === 'string',
        );
      }
    }
  } catch {
    items = [];
  }

  sessionStorage.removeItem(ADDON_SIDEBAR_EXPAND_SESSION_KEY);
  return items;
}

export function queueAddonTour(slug: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  sessionStorage.setItem(ADDON_TOUR_PENDING_SESSION_KEY, slug);
  queueSidebarExpandForAddon(slug);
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
