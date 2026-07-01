import { formatTenantSlug, normalizeSlugInput } from './slug.utils';

describe('formatTenantSlug', () => {
  it('converts organization names to hyphenated slugs', () => {
    expect(formatTenantSlug('Hello World')).toBe('hello-world');
    expect(formatTenantSlug('Acme Property Group')).toBe('acme-property-group');
  });

  it('strips invalid characters and normalizes case', () => {
    expect(formatTenantSlug('  Craft & Co.  ')).toBe('craft-co');
  });

  it('pads very short names to meet minimum length', () => {
    expect(formatTenantSlug('Hi')).toBe('hi-workspace');
  });

  it('falls back when name has no alphanumeric characters', () => {
    expect(formatTenantSlug('!!!')).toBe('workspace');
  });
});

describe('normalizeSlugInput', () => {
  it('normalizes typed slug values', () => {
    expect(normalizeSlugInput('Craft Co')).toBe('craft-co');
    expect(normalizeSlugInput('  HELLO-WORLD  ')).toBe('hello-world');
  });
});
