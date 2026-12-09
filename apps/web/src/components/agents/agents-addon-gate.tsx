'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import { UserCheck } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function AgentsAddonGate({
  title,
  description,
  children,
  action,
  hideHeader = false,
}: {
  title: string;
  description: string;
  children: ReactNode;
  action?: ReactNode;
  hideHeader?: boolean;
}) {
  const properties = useAddonAccess(ADDON_SLUGS.PROPERTIES);
  const agents = useAddonAccess(ADDON_SLUGS.AGENTS);
  const addonsLoading =
    (properties.isLoading && !properties.hasAccess) ||
    (agents.isLoading && !agents.hasAccess);

  if (addonsLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading agents…</p>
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
            description="Field agents work with your property portfolio."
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
                first — field agents work with your property portfolio.
              </p>
            </CardBody>
          </Card>
        )}
      </>
    );
  }

  if (!agents.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Agents"
          addonSlug={ADDON_SLUGS.AGENTS}
          needsRenewal={agents.needsRenewal}
          icon={<UserCheck className="h-5 w-5" />}
          description="Manage sales agents, assign listings, track commissions on payments and closed sales, and process payouts."
        />
      </>
    );
  }

  return (
    <>
      {!hideHeader ? (
        <PageHeader title={title} description={description} action={action} />
      ) : null}
      {children}
    </>
  );
}
