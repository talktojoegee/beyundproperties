'use client';

import { isCoreAddonSlug } from '@saas/constants';
import { useInstalledAddons, useMarketplaceCatalog } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Badge, Card, CardBody } from '@saas/ui';
import { Package } from 'lucide-react';
import { notFound } from 'next/navigation';
import { useMemo } from 'react';

export function GenericAddonPage({ addonSlug }: { addonSlug: string }) {
  const {
    data: catalog,
    isPending: catalogPending,
    isFetching: catalogFetching,
  } = useMarketplaceCatalog();
  const {
    data: installed,
    isPending: installedPending,
    isFetching: installedFetching,
  } = useInstalledAddons();

  const addon = useMemo(
    () => catalog?.find((item) => item.slug === addonSlug),
    [catalog, addonSlug],
  );

  const tenantAddon = useMemo(
    () => installed?.find((item) => item.addonSlug === addonSlug),
    [installed, addonSlug],
  );

  const isLoading =
    catalogPending ||
    installedPending ||
    ((catalogFetching || installedFetching) && !tenantAddon);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading module…</p>
      </div>
    );
  }

  if (!tenantAddon && !isCoreAddonSlug(addonSlug)) {
    notFound();
  }

  const title = addon?.name ?? tenantAddon?.addonName ?? addonSlug;
  const description =
    addon?.description ??
    `Manage ${title} in your workspace. Full workflows are coming soon.`;

  return (
    <>
      <PageHeader title={title} description={description} />

      <Card>
        <CardBody>
          <div className="mb-4 flex items-start gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/40">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {description}
              </p>
            </div>
          </div>
          {tenantAddon?.status ? (
            <Badge tone="brand" className="mb-4 capitalize">
              {tenantAddon.status}
            </Badge>
          ) : null}
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {title} is part of your workspace. Full feature workflows are coming
            soon.
          </p>
        </CardBody>
      </Card>
    </>
  );
}
