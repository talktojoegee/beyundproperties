import { TENANT_HEADER } from '@saas/constants';
import { Request } from 'express';
import { resolveTenantSlug } from './resolve-tenant-slug.util';

function mockRequest(overrides: Partial<Request>): Request {
  return {
    headers: {},
    ...overrides,
  } as Request;
}

describe('resolveTenantSlug', () => {
  it('resolves slug from header', () => {
    const req = mockRequest({
      headers: { [TENANT_HEADER]: 'Acme' },
    });

    expect(resolveTenantSlug(req, 'example.com')).toBe('acme');
  });

  it('resolves slug from subdomain', () => {
    const req = mockRequest({
      headers: { host: 'acme.example.com' },
    });

    expect(resolveTenantSlug(req, 'example.com')).toBe('acme');
  });

  it('resolves slug from localhost subdomain', () => {
    const req = mockRequest({
      headers: { host: 'acme.localhost:3000' },
    });

    expect(resolveTenantSlug(req, 'localhost')).toBe('acme');
  });

  it('ignores reserved subdomains', () => {
    const req = mockRequest({
      headers: { host: 'api.example.com' },
    });

    expect(resolveTenantSlug(req, 'example.com')).toBeNull();
  });
});
