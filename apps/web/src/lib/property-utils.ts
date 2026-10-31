import type { PropertyStatusOptionDto } from '@saas/types';
import { isProtectedPropertyStatus } from '@saas/constants';

export { isProtectedPropertyStatus };

type BadgeTone =
  | 'gray'
  | 'green'
  | 'red'
  | 'amber'
  | 'blue'
  | 'brand'
  | 'violet';

const STATUS_COLOR_MAP: Record<string, BadgeTone> = {
  gray: 'gray',
  green: 'green',
  red: 'red',
  amber: 'amber',
  blue: 'blue',
  brand: 'brand',
  violet: 'violet',
};

export function getStatusBadgeTone(color?: string): BadgeTone {
  if (!color) {
    return 'gray';
  }
  return STATUS_COLOR_MAP[color] ?? 'gray';
}

export function getStatusLabel(
  slug: string,
  statuses?: PropertyStatusOptionDto[],
): string {
  const match = statuses?.find((status) => status.slug === slug);
  if (match) {
    return match.label;
  }
  return slug.replace(/_/g, ' ');
}

export function formatStatusSlug(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function formatPropertySlug(title: string): string {
  return (
    title
      .trim()
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 200) || 'property'
  );
}

export function propertyHref(property: {
  id: string;
  slug?: string | null;
}): string {
  return `/properties/${property.slug || property.id}`;
}

export function propertyEditHref(property: {
  id: string;
  slug?: string | null;
}): string {
  return `${propertyHref(property)}/edit`;
}

export function propertyUnitHref(
  property: { id: string; slug?: string | null },
  unitId: string,
): string {
  return `${propertyHref(property)}/units/${unitId}`;
}

export function leaseUnitHref(lease: {
  unitId: string;
  propertyId?: string | null;
  propertySlug?: string | null;
}): string | null {
  if (!lease.unitId || (!lease.propertyId && !lease.propertySlug)) {
    return null;
  }

  return propertyUnitHref(
    { id: lease.propertyId || '', slug: lease.propertySlug },
    lease.unitId,
  );
}

export function buildingHref(buildingId: string): string {
  return `/dashboard/properties/buildings/${buildingId}`;
}

export function tenantProfileHref(residentId: string): string {
  return `/dashboard/properties/tenancy/tenants/${residentId}`;
}

export const ENTITY_NAME_LINK_CLASS =
  'font-medium text-brand-700 hover:underline dark:text-brand-400';

export function sanitizePropertyHtml(html: string): string {
  if (!html.trim()) {
    return '';
  }

  if (typeof window === 'undefined') {
    return html
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+="[^"]*"/gi, '')
      .replace(/\son\w+='[^']*'/gi, '');
  }

  const template = document.createElement('template');
  template.innerHTML = html;
  template.content
    .querySelectorAll('script,style,iframe,object,embed')
    .forEach((node) => {
      node.remove();
    });
  template.content.querySelectorAll('*').forEach((node) => {
    for (const attribute of [...node.attributes]) {
      if (attribute.name.startsWith('on')) {
        node.removeAttribute(attribute.name);
      }
    }
  });
  return template.innerHTML;
}

export function resolveTenantPhotoUrl(path?: string | null): string | null {
  if (!path) {
    return null;
  }
  return resolveApiAssetUrl(path);
}

export function resolveApiAssetUrl(path: string): string {
  if (path.startsWith('http')) {
    return path;
  }

  const apiBase =
    process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3002/api/v1';
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');
  const apiPrefix = '/api/v1';

  let normalized = path.startsWith('/') ? path : `/${path}`;

  // Property images may be returned as tenantId/propertyId/fileName
  if (!normalized.startsWith(apiPrefix) && !normalized.includes('/uploads/')) {
    normalized = `${apiPrefix}/uploads/properties${normalized}`;
  }

  return `${origin}${normalized}`;
}
