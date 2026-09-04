'use client';

import { useAuth } from '@saas/web-auth';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';
import {
  captureEvent,
  capturePageView,
  identifyUser,
  initPostHog,
  isPostHogEnabled,
  resetAnalytics,
} from '../lib/posthog';
import {
  identifySentryUser,
  isSentryEnabled,
  resetSentryUser,
} from '../lib/sentry';
import { registerAnalyticsSink } from '@saas/constants';

function PostHogPageViews() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!isPostHogEnabled() || !pathname) return;
    const query = searchParams?.toString();
    capturePageView(query ? `${pathname}?${query}` : pathname);
  }, [pathname, searchParams]);

  return null;
}

function PostHogIdentity() {
  const { user, tenant, isAuthenticated } = useAuth();
  const lastId = useRef<string | null>(null);

  useEffect(() => {
    if (!isPostHogEnabled() && !isSentryEnabled()) return;

    if (!isAuthenticated || !user) {
      if (lastId.current) {
        resetAnalytics();
        resetSentryUser();
        lastId.current = null;
      }
      return;
    }

    const key = `${user.id}:${tenant?.id ?? ''}`;
    if (lastId.current === key) return;
    lastId.current = key;

    identifyUser({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      tenantId: tenant?.id,
      tenantSlug: tenant?.slug,
      tenantName: tenant?.name,
    });
    identifySentryUser({
      id: user.id,
      tenantId: tenant?.id,
      tenantSlug: tenant?.slug,
    });
  }, [isAuthenticated, user, tenant]);

  return null;
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    initPostHog();
    registerAnalyticsSink((event, properties) => {
      captureEvent(event, properties);
    });
    return () => registerAnalyticsSink(null);
  }, []);

  if (!isPostHogEnabled() && !isSentryEnabled()) {
    return <>{children}</>;
  }

  return (
    <>
      <PostHogIdentity />
      {isPostHogEnabled() ? (
        <Suspense fallback={null}>
          <PostHogPageViews />
        </Suspense>
      ) : null}
      {children}
    </>
  );
}
