import { DEFAULT_TENANT_INDUSTRY_ID } from '@saas/constants';
import {
  buildRegisterInput,
  forgotPasswordSchema,
  loginSchema,
  registerApiSchema,
  registerSchema,
  resetPasswordFormSchema,
  resolveTenantSlug,
  toRegisterInput,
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
      industryId: DEFAULT_TENANT_INDUSTRY_ID,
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
      industryId: DEFAULT_TENANT_INDUSTRY_ID,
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
      industryId: DEFAULT_TENANT_INDUSTRY_ID,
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
      industryId: DEFAULT_TENANT_INDUSTRY_ID,
    });

    expect(result.success).toBe(false);
  });

  it('strips bot-protection fields for register persistence', () => {
    const parsed = registerApiSchema.parse({
      email: 'owner@example.com',
      password: 'Password1',
      firstName: 'Jane',
      lastName: 'Doe',
      tenantName: 'Acme Properties',
      tenantSlug: 'acme',
      industryId: DEFAULT_TENANT_INDUSTRY_ID,
      website: '',
      startedAt: Date.now() - 10_000,
      turnstileToken: 'test-token',
    });

    const input = toRegisterInput(parsed);
    expect(input).not.toHaveProperty('startedAt');
    expect(input).not.toHaveProperty('website');
    expect(input.email).toBe('owner@example.com');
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

  it('requires matching passwords on the reset form', () => {
    const result = resetPasswordFormSchema.safeParse({
      password: 'Password1',
      confirmPassword: 'Password2',
    });

    expect(result.success).toBe(false);
  });

  it('accepts a matching reset password form', () => {
    const result = resetPasswordFormSchema.safeParse({
      password: 'Password1',
      confirmPassword: 'Password1',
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
