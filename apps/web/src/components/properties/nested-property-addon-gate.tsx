'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import Link from 'next/link';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

/**
 * Gates a Properties-section module that depends on the premium Properties addon.
 */
export function NestedPropertyAddonGate({
  addonSlug,
  name,
  title,
  description,
  promptDescription,
  icon,
  children,
  action,
  hideHeader = false,
  requireProperties = true,
}: {
  addonSlug: string;
  name: string;
  title: string;
  description: string;
  promptDescription: string;
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  hideHeader?: boolean;
  /** Set false only for modules that do not require Properties (none today). */
  requireProperties?: boolean;
}) {
  const properties = useAddonAccess(ADDON_SLUGS.PROPERTIES);
  const module = useAddonAccess(addonSlug);

  if (properties.isLoading || module.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">
          Loading {name.toLowerCase()}…
        </p>
      </div>
    );
  }

  if (requireProperties && !properties.hasAccess) {
    return (
      <>
        {!hideHeader ? (
          <PageHeader title={title} description={description} action={action} />
        ) : null}
        {properties.needsRenewal ? (
          <AddonSubscriptionPrompt
            name="Properties"
            addonSlug={ADDON_SLUGS.PROPERTIES}
            needsRenewal
            description={`${name} requires an active Properties subscription.`}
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
                first — {name} depends on your property portfolio.
              </p>
            </CardBody>
          </Card>
        )}
      </>
    );
  }

  if (!module.hasAccess) {
    return (
      <>
        {!hideHeader ? (
          <PageHeader title={title} description={description} action={action} />
        ) : null}
        <AddonSubscriptionPrompt
          name={name}
          addonSlug={addonSlug}
          needsRenewal={module.needsRenewal}
          icon={icon}
          description={promptDescription}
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
