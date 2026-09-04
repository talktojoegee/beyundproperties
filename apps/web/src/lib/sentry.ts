import * as Sentry from '@sentry/nextjs';

export function isSentryEnabled() {
  return Boolean(process.env['NEXT_PUBLIC_SENTRY_DSN']);
}

export function identifySentryUser(input: {
  id: string;
  tenantId?: string | null;
  tenantSlug?: string | null;
}) {
  if (!isSentryEnabled()) return;

  Sentry.setUser({ id: input.id });
  if (input.tenantId) {
    Sentry.setTag('tenantId', input.tenantId);
  }
  if (input.tenantSlug) {
    Sentry.setTag('tenantSlug', input.tenantSlug);
  }
}

export function resetSentryUser() {
  if (!isSentryEnabled()) return;
  Sentry.setUser(null);
}
