import {
  buildRegisterInput,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resolveTenantSlug,
} from './auth.schemas';

describe('auth schemas', () => {
  it('validates register input', () => {
    const result = registerSchema.safeParse({
      email: 'owner@example.com',
      password: 'Password1',
      firstName: 'Jane',
      lastName: 'Doe',
      tenantName: 'Acme Properties',
      tenantSlug: 'acme',
    });

    expect(result.success).toBe(true);
  });

  it('builds register input without slug for backend generation', () => {
    const result = buildRegisterInput({
      email: 'owner@example.com',
      password: 'Password1',
      firstName: 'Jane',
      lastName: 'Doe',
      tenantName: 'Hello World',
      tenantSlug: '',
    });

    expect(result.tenantSlug).toBeUndefined();
  });

  it('builds register input with a custom slug', () => {
    const result = buildRegisterInput({
      email: 'owner@example.com',
      password: 'Password1',
      firstName: 'Jane',
      lastName: 'Doe',
      tenantName: 'Hello World',
      tenantSlug: 'craft',
    });

    expect(result.tenantSlug).toBe('craft');
  });

  it('rejects weak passwords', () => {
    const result = registerSchema.safeParse({
      email: 'owner@example.com',
      password: 'weak',
      firstName: 'Jane',
      lastName: 'Doe',
      tenantName: 'Acme Properties',
      tenantSlug: 'acme',
    });

    expect(result.success).toBe(false);
  });

  it('validates login input', () => {
    const result = loginSchema.safeParse({
      email: 'owner@example.com',
      password: 'Password1',
      rememberMe: true,
    });

    expect(result.success).toBe(true);
  });

  it('validates forgot password input', () => {
    const result = forgotPasswordSchema.safeParse({
      email: 'owner@example.com',
    });

    expect(result.success).toBe(true);
  });
});

describe('resolveTenantSlug', () => {
  it('uses custom slug when provided', () => {
    expect(
      resolveTenantSlug({ tenantName: 'Hello World', tenantSlug: 'craft' }),
    ).toBe('craft');
  });

  it('generates from organization name when slug is omitted', () => {
    expect(resolveTenantSlug({ tenantName: 'Hello World' })).toBe(
      'hello-world',
    );
  });
});
