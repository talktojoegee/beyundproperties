import { createRoleSchema } from './rbac.schemas';

describe('rbac schemas', () => {
  it('validates custom role creation', () => {
    const result = createRoleSchema.safeParse({
      name: 'Leasing Team',
      slug: 'leasing-team',
      description: 'Handles leasing operations',
      permissionSlugs: ['property:read', 'property:update'],
    });

    expect(result.success).toBe(true);
  });

  it('rejects invalid role slugs', () => {
    const result = createRoleSchema.safeParse({
      name: 'Bad Role',
      slug: 'Bad Role',
      permissionSlugs: [],
    });

    expect(result.success).toBe(false);
  });
});
