import * as Sentry from '@sentry/nestjs';

type RequestUser = {
  userId?: string;
  tenantId?: string;
  tenantSlug?: string;
};

export function applySentryRequestContext(request: {
  user?: RequestUser;
  method?: string;
  originalUrl?: string;
  url?: string;
}): void {
  const user = request.user;
  if (user?.userId) {
    Sentry.setUser({ id: user.userId });
  } else {
    Sentry.setUser(null);
  }

  if (user?.tenantId) {
    Sentry.setTag('tenantId', user.tenantId);
  }
  if (user?.tenantSlug) {
    Sentry.setTag('tenantSlug', user.tenantSlug);
  }
  if (request.method) {
    Sentry.setTag('http.method', request.method);
  }
  const path = request.originalUrl ?? request.url;
  if (path) {
    Sentry.setTag('http.route', path.split('?')[0] ?? path);
  }
}
