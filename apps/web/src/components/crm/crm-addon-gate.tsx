'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Users } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';
import { getAddonScheduleCaption } from '../../lib/marketplace-utils';

export function CrmAddonGate({
  title = 'CRM',
  description = 'Contacts, leads, invoices, and pipeline for your workspace.',
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  const { hasAccess, needsRenewal, isLoading, addon } = useAddonAccess(
    ADDON_SLUGS.CRM,
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading CRM…</p>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} />
        <AddonSubscriptionPrompt
          name="CRM"
          addonSlug={ADDON_SLUGS.CRM}
          needsRenewal={needsRenewal}
          scheduleCaption={getAddonScheduleCaption(addon)}
          icon={<Users className="h-5 w-5" />}
          description="Install the CRM addon from the marketplace to manage contacts, leads, invoices, and your sales pipeline."
        />
      </>
    );
  }

  return <>{children}</>;
}
