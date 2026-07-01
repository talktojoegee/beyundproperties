const TENANT_SLUG_MIN = 3;
const TENANT_SLUG_MAX = 63;

/** Normalize user-typed slug input (does not pad short values). */
export function normalizeSlugInput(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, TENANT_SLUG_MAX);
}

/** SEO-friendly tenant slug from an organization name. */
export function formatTenantSlug(name: string): string {
  let slug = name
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, TENANT_SLUG_MAX);

  if (!slug) {
    return 'workspace';
  }

  if (slug.length < TENANT_SLUG_MIN) {
    slug = `${slug}-workspace`
      .slice(0, TENANT_SLUG_MAX)
      .replace(/^-+|-+$/g, '');
  }

  return slug || 'workspace';
}
