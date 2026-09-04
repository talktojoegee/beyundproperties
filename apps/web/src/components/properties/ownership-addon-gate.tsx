'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import { Users } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function OwnershipAddonGate({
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
  const ownership = useAddonAccess(ADDON_SLUGS.OWNERSHIP);

  if (properties.isLoading || ownership.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading ownership…</p>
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
            description="Ownership & Allocation requires an active Properties subscription."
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
                first — Ownership & Allocation is a Properties add-on.
              </p>
            </CardBody>
          </Card>
        )}
      </>
    );
  }

  if (!ownership.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Ownership & Allocation"
          addonSlug={ADDON_SLUGS.OWNERSHIP}
          needsRenewal={ownership.needsRenewal}
          icon={<Users className="h-5 w-5" />}
          description="Manage owners, ownership records, allocation requests, and transfers as a paid Properties add-on."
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
