import { TenantContext } from './tenant.context';

describe('TenantContext', () => {
  it('stores and retrieves tenant data within run scope', () => {
    TenantContext.run(() => {
      TenantContext.patch({
        tenantId: 'tenant-1',
        slug: 'acme',
        bypass: false,
        config: {},
        branding: {},
      });

      expect(TenantContext.tenantId).toBe('tenant-1');
      expect(TenantContext.get()?.slug).toBe('acme');
    });

    expect(TenantContext.get()).toBeUndefined();
  });

  it('isolates concurrent contexts', async () => {
    const results = await Promise.all([
      new Promise<string | undefined>((resolve) => {
        TenantContext.run(() => {
          TenantContext.patch({
            tenantId: 'tenant-a',
            bypass: false,
            config: {},
            branding: {},
          });
          setTimeout(() => resolve(TenantContext.tenantId), 10);
        });
      }),
      new Promise<string | undefined>((resolve) => {
        TenantContext.run(() => {
          TenantContext.patch({
            tenantId: 'tenant-b',
            bypass: false,
            config: {},
            branding: {},
          });
          resolve(TenantContext.tenantId);
        });
      }),
    ]);

    expect(results).toEqual(['tenant-a', 'tenant-b']);
  });
});
