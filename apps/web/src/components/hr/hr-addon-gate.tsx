'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { UsersRound } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function HrAddonGate({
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
    hasAccess: hasHr,
    needsRenewal,
    isLoading,
  } = useAddonAccess(ADDON_SLUGS.HR);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading HR…</p>
      </div>
    );
  }

  if (!hasHr) {
    return (
      <>
        <PageHeader title={title} description={description} />
        <AddonSubscriptionPrompt
          name="HR"
          addonSlug={ADDON_SLUGS.HR}
          needsRenewal={needsRenewal}
          icon={<UsersRound className="h-5 w-5" />}
          description="Install the free HR addon from the marketplace to manage employees and departments."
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
