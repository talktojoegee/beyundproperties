type NavigationProgressListener = (active: boolean) => void;

let activeNavigationCount = 0;
const listeners = new Set<NavigationProgressListener>();

function notifyListeners() {
  const active = activeNavigationCount > 0;
  listeners.forEach((listener) => listener(active));
}

export function beginNavigation() {
  activeNavigationCount += 1;
  notifyListeners();
}

export function endNavigation() {
  activeNavigationCount = Math.max(0, activeNavigationCount - 1);
  notifyListeners();
}

export function resetNavigation() {
  activeNavigationCount = 0;
  notifyListeners();
}

export function subscribeNavigationProgress(
  listener: NavigationProgressListener,
) {
  listeners.add(listener);
  listener(activeNavigationCount > 0);

  return () => {
    listeners.delete(listener);
  };
}

export function getActiveNavigationCount() {
  return activeNavigationCount;
}

/** True when the click should start in-app route loading feedback. */
export function shouldTrackNavigationClick(
  event: MouseEvent,
  anchor: HTMLAnchorElement,
): boolean {
  if (event.defaultPrevented) return false;
  if (event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  if (anchor.target && anchor.target !== '_self') return false;
  if (anchor.hasAttribute('download')) return false;
  if (anchor.getAttribute('rel')?.includes('external')) return false;

  const href = anchor.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('mailto:')) return false;
  if (href.startsWith('tel:') || href.startsWith('javascript:')) return false;

  let url: URL;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return false;
  }

  if (url.origin !== window.location.origin) return false;
  if (
    url.pathname === window.location.pathname &&
    url.search === window.location.search
  ) {
    return false;
  }

  return true;
}
