import { formatTenantSlug, normalizeSlugInput } from '@saas/validation';

function getWorkspaceHost(slug: string): string {
  const preview = slug || 'your-workspace';
  const rootDomain = process.env['NEXT_PUBLIC_ROOT_DOMAIN'] ?? 'localhost';

  if (rootDomain === 'localhost') {
    return `${preview}.localhost`;
  }

  return `${preview}.${rootDomain}`;
}

export function resolveWorkspacePreviewSlug(
  slug: string | undefined,
  organizationName: string | undefined,
): string {
  if (slug?.trim()) {
    return normalizeSlugInput(slug) || 'your-workspace';
  }

  if (organizationName?.trim()) {
    return formatTenantSlug(organizationName);
  }

  return 'your-workspace';
}

export function WorkspaceUrlPreview({
  slug,
  organizationName,
}: {
  slug?: string;
  organizationName?: string;
}) {
  const previewSlug = resolveWorkspacePreviewSlug(slug, organizationName);
  const host = getWorkspaceHost(previewSlug);

  return (
    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
      <span className="font-semibold text-brand-600 dark:text-brand-400">
        {host}
      </span>
    </p>
  );
}
