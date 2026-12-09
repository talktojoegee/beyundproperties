'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Building2 } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function PropertiesAddonGate({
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
  const {
    hasAccess: hasProperties,
    needsRenewal,
    isLoading,
  } = useAddonAccess(ADDON_SLUGS.PROPERTIES);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading properties…</p>
      </div>
    );
  }

  if (!hasProperties) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Properties"
          addonSlug={ADDON_SLUGS.PROPERTIES}
          needsRenewal={needsRenewal}
          icon={<Building2 className="h-5 w-5" />}
          description="Manage buildings, units, owners, and property settings across your portfolio from one workspace."
        />
      </>
    );
  }

  return (
    <>
      {hideHeader ? null : (
        <PageHeader title={title} description={description} action={action} />
      )}
      {children}
    </>
  );
}
