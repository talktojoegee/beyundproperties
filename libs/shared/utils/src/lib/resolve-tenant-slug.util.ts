import { TENANT_HEADER } from '@saas/constants';
import { Request } from 'express';

const RESERVED_SUBDOMAINS = new Set(['www', 'api', 'app', 'admin', 'platform']);

export function resolveTenantSlug(
  req: Request,
  rootDomain: string,
): string | null {
  const headerValue =
    req.headers[TENANT_HEADER.toLowerCase()] ?? req.headers[TENANT_HEADER];

  if (typeof headerValue === 'string' && headerValue.trim()) {
    return headerValue.trim().toLowerCase();
  }

  const host = (req.headers.host ?? '').split(':')[0]?.toLowerCase();
  if (!host) {
    return null;
  }

  if (rootDomain === 'localhost') {
    if (host.endsWith('.localhost')) {
      const subdomain = host.slice(0, -'.localhost'.length);
      return normalizeSubdomain(subdomain);
    }
    return null;
  }

  const suffix = `.${rootDomain}`;
  if (host.endsWith(suffix) && host.length > suffix.length) {
    const subdomain = host.slice(0, -suffix.length);
    return normalizeSubdomain(subdomain);
  }

  return null;
}

function normalizeSubdomain(subdomain: string): string | null {
  if (
    !subdomain ||
    subdomain.includes('.') ||
    RESERVED_SUBDOMAINS.has(subdomain)
  ) {
    return null;
  }
  return subdomain;
}

export function isPlatformRoute(path: string, platformPrefix: string): boolean {
  return path === platformPrefix || path.startsWith(`${platformPrefix}/`);
}
