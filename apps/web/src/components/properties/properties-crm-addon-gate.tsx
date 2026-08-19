'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { Users } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';
import { getAddonScheduleCaption } from '../../lib/marketplace-utils';
import { getAddonScheduleCaption } from '../../lib/marketplace-utils';

export function PropertiesCrmAddonGate({
  children,
  featureLabel = 'This section',
}: {
  children: ReactNode;
  featureLabel?: string;
}) {
  const { hasAccess: hasCrm, needsRenewal, isLoading, addon } = useAddonAccess(
    ADDON_SLUGS.CRM,
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Checking CRM subscription…</p>
      </div>
    );
  }

  if (!hasCrm) {
    return (
      <AddonSubscriptionPrompt
        name="CRM"
        addonSlug={ADDON_SLUGS.CRM}
        needsRenewal={needsRenewal}
        scheduleCaption={getAddonScheduleCaption(addon)}
        icon={<Users className="h-5 w-5" />}
        description={`${featureLabel} links owners, tenants, and compliance records to your CRM contacts. Install the CRM addon to manage people in one place and keep property workflows in sync.`}
      />
    );
  }

  return <>{children}</>;
}
