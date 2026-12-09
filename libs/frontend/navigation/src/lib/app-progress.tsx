'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  beginNavigation,
  endNavigation,
  resetNavigation,
  shouldTrackNavigationClick,
  subscribeNavigationProgress,
} from './navigation-progress';

const NAV_SAFETY_TIMEOUT_MS = 10_000;
const API_SAFETY_TIMEOUT_MS = 20_000;

/**
 * App-wide loading feedback: top progress bar + soft page veil while
 * in-app routes change or API requests are in flight.
 */
export function AppProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ''}`;

  const [navActive, setNavActive] = useState(false);
  const [apiActive, setApiActive] = useState(false);
  const [visible, setVisible] = useState(false);
  const [showVeil, setShowVeil] = useState(false);
  const [barWidth, setBarWidth] = useState(0);
  const [completing, setCompleting] = useState(false);
  const startedForRoute = useRef<string | null>(null);

  const busy = navActive || apiActive;

  useEffect(() => {
    return subscribeNavigationProgress(setNavActive);
  }, []);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    void import('@saas/api-client').then(({ subscribeRequestProgress }) => {
      if (cancelled) return;
      unsubscribe = subscribeRequestProgress(setApiActive);
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (!shouldTrackNavigationClick(event, anchor)) return;

      startedForRoute.current = routeKey;
      beginNavigation();
    };

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [routeKey]);

  useEffect(() => {
    if (!navActive) return;
    if (startedForRoute.current === routeKey) return;

    startedForRoute.current = null;
    resetNavigation();
  }, [routeKey, navActive]);

  useEffect(() => {
    if (!navActive) return;
    const timer = window.setTimeout(
      () => resetNavigation(),
      NAV_SAFETY_TIMEOUT_MS,
    );
    return () => window.clearTimeout(timer);
  }, [navActive, routeKey]);

  useEffect(() => {
    if (!apiActive) return;
    const timer = window.setTimeout(() => {
      void import('@saas/api-client').then(({ resetRequestProgress }) => {
        resetRequestProgress();
      });
    }, API_SAFETY_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [apiActive]);

  useEffect(() => {
    const onPageHide = () => resetNavigation();
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  useEffect(() => {
    if (!busy) {
      return undefined;
    }

    setCompleting(false);
    setVisible(true);
    setBarWidth(12);
    const tick = window.setInterval(() => {
      setBarWidth((current) => {
        if (current >= 88) return current;
        const step = current < 40 ? 8 : current < 70 ? 3 : 0.8;
        return Math.min(88, current + step);
      });
    }, 180);
    return () => window.clearInterval(tick);
  }, [busy]);

  useEffect(() => {
    if (busy || !visible) {
      return undefined;
    }

    setCompleting(true);
    setShowVeil(false);
    setBarWidth(100);
    const hide = window.setTimeout(() => {
      setVisible(false);
      setCompleting(false);
      setBarWidth(0);
    }, 280);
    return () => window.clearTimeout(hide);
  }, [busy, visible]);

  useEffect(() => {
    if (!navActive) {
      setShowVeil(false);
      return undefined;
    }
    // Delay the full-page veil so instant navigations don't flash.
    const timer = window.setTimeout(() => setShowVeil(true), 140);
    return () => window.clearTimeout(timer);
  }, [navActive]);

  if (!visible) {
    return null;
  }

  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-[110] h-[2px] overflow-hidden transition-opacity duration-200 ${
          busy || completing ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="h-full origin-left bg-gradient-to-r from-brand-400 via-brand-600 to-sky-400 shadow-[0_0_12px_rgba(37,99,235,0.45)] transition-[width] duration-200 ease-out"
          style={{ width: `${barWidth}%` }}
        />
      </div>

      {showVeil ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-50/55 backdrop-blur-[1.5px] transition-opacity duration-200 dark:bg-slate-950/55"
        >
          <span className="sr-only">Loading page</span>
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/40 bg-white/80 px-6 py-5 shadow-lg shadow-slate-900/10 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 dark:shadow-black/30">
            <div className="relative h-9 w-9">
              <div className="absolute inset-0 rounded-full border-2 border-brand-500/20" />
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand-600 border-r-brand-400" />
            </div>
            <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
              Loading…
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Call before programmatic `router.push` / `router.replace` when needed. */
export function markNavigationStart() {
  beginNavigation();
}

export function markNavigationEnd() {
  endNavigation();
}
