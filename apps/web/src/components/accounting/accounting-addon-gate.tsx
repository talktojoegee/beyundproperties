'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Calculator } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function AccountingAddonGate({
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
  const {
    hasAccess: hasAccounting,
    needsRenewal,
    isLoading,
  } = useAddonAccess(ADDON_SLUGS.ACCOUNTING);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading accounting…</p>
      </div>
    );
  }

  if (!hasAccounting) {
    return (
      <>
        <PageHeader title={title} description={description} />
        <AddonSubscriptionPrompt
          name="Accounting"
          addonSlug={ADDON_SLUGS.ACCOUNTING}
          needsRenewal={needsRenewal}
          icon={<Calculator className="h-5 w-5" />}
          description="Install the Accounting addon from the marketplace to use this feature."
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
