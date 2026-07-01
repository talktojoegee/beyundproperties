import { applyTenantScopeToArgs } from './tenant-scope.util';

describe('applyTenantScopeToArgs', () => {
  const tenantId = '11111111-1111-1111-1111-111111111111';

  it('scopes findMany where clause', () => {
    const result = applyTenantScopeToArgs(
      'findMany',
      { where: { status: 'active' } },
      tenantId,
    );

    expect(result.where).toEqual({
      status: 'active',
      tenantId,
    });
  });

  it('injects tenantId on create', () => {
    const result = applyTenantScopeToArgs(
      'create',
      { data: { userId: 'user-1' } },
      tenantId,
    );

    expect(result.data).toEqual({
      userId: 'user-1',
      tenantId,
    });
  });

  it('does not override explicit tenantId', () => {
    const explicit = '22222222-2222-2222-2222-222222222222';
    const result = applyTenantScopeToArgs(
      'create',
      { data: { tenantId: explicit, userId: 'user-1' } },
      tenantId,
    );

    expect(result.data).toEqual({
      tenantId: explicit,
      userId: 'user-1',
    });
  });
});
