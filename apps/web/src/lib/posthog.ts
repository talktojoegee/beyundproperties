import posthog from 'posthog-js';
import { ANALYTICS_GROUPS, type AnalyticsEventName } from '@saas/constants';

const KEY = process.env['NEXT_PUBLIC_POSTHOG_KEY'];
const HOST =
  process.env['NEXT_PUBLIC_POSTHOG_HOST'] ?? 'https://us.i.posthog.com';

let initialized = false;

export function isPostHogEnabled() {
  return Boolean(KEY);
}

export function initPostHog() {
  if (typeof window === 'undefined' || !KEY || initialized) {
    return;
  }

  posthog.init(KEY, {
    api_host: HOST,
    person_profiles: 'identified_only',
    capture_pageview: false, // App Router — we capture manually
    capture_pageleave: true,
    persistence: 'localStorage+cookie',
    loaded: (client) => {
      if (process.env.NODE_ENV === 'development') {
        client.debug(false);
      }
    },
  });
  initialized = true;
}

export function getPostHog() {
  return isPostHogEnabled() ? posthog : null;
}

export function identifyUser(input: {
  id: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  tenantId?: string | null;
  tenantSlug?: string | null;
  tenantName?: string | null;
}) {
  const client = getPostHog();
  if (!client) return;

  client.identify(input.id, {
    email: input.email ?? undefined,
    first_name: input.firstName ?? undefined,
    last_name: input.lastName ?? undefined,
    name:
      [input.firstName, input.lastName].filter(Boolean).join(' ') || undefined,
  });

  if (input.tenantId) {
    client.group(ANALYTICS_GROUPS.TENANT, input.tenantId, {
      slug: input.tenantSlug ?? undefined,
      name: input.tenantName ?? undefined,
    });
  }
}

export function resetAnalytics() {
  getPostHog()?.reset();
}

export function captureEvent(
  event: AnalyticsEventName | string,
  properties?: Record<string, string | number | boolean | null | undefined>,
) {
  getPostHog()?.capture(event, properties);
}

export function capturePageView(pathname: string) {
  getPostHog()?.capture('$pageview', { $current_url: pathname });
}
