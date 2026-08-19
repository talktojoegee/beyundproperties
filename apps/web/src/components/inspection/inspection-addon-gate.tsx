'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function InspectionAddonGate({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const properties = useAddonAccess(ADDON_SLUGS.PROPERTIES);
  const inspection = useAddonAccess(ADDON_SLUGS.INSPECTION);

  if (properties.isLoading || inspection.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading inspections…</p>
      </div>
    );
  }

  if (!properties.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        {properties.needsRenewal ? (
          <AddonSubscriptionPrompt
            name="Properties"
            addonSlug={ADDON_SLUGS.PROPERTIES}
            needsRenewal
            description="Inspections are tied to your property records."
          />
        ) : (
          <Card>
            <CardBody>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Install the{' '}
                <Link
                  href="/dashboard/marketplace"
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  Properties addon
                </Link>{' '}
                first — inspections are tied to your property records.
              </p>
            </CardBody>
          </Card>
        )}
      </>
    );
  }

  if (!inspection.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Inspections"
          addonSlug={ADDON_SLUGS.INSPECTION}
          needsRenewal={inspection.needsRenewal}
          icon={<Search className="h-5 w-5" />}
          description="Standardize property inspections with checklists, photos, and shareable reports for owners and tenants."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title={title} description={description} action={action} />
      {children}
    </>
  );
}
