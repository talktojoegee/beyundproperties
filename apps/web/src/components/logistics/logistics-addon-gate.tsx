'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Truck } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function LogisticsAddonGate({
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
  const { hasAccess, needsRenewal, isLoading } = useAddonAccess(
    ADDON_SLUGS.LOGISTICS,
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading logistics…</p>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Logistics & Parcel Management"
          addonSlug={ADDON_SLUGS.LOGISTICS}
          needsRenewal={needsRenewal}
          icon={<Truck className="h-5 w-5" />}
          description="Create shipments, track parcels, manage riders and COD, and run courier operations from your workspace."
        />
      </>
    );
  }

  return <>{children}</>;
}
