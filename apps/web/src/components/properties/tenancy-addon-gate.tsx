'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import { Building2 } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function TenancyAddonGate({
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
  const tenancy = useAddonAccess(ADDON_SLUGS.TENANCY);

  if (properties.isLoading || tenancy.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading tenancy…</p>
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
            description="Tenancy & Occupancy requires an active Properties subscription."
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
                first — Tenancy & Occupancy is a Properties add-on.
              </p>
            </CardBody>
          </Card>
        )}
      </>
    );
  }

  if (!tenancy.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Tenancy & Occupancy"
          addonSlug={ADDON_SLUGS.TENANCY}
          needsRenewal={tenancy.needsRenewal}
          icon={<Building2 className="h-5 w-5" />}
          description="Run tenant registration, leases, occupancy, renewals, and rent reminders as a paid Properties add-on."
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
