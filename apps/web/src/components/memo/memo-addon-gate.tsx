'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { ScrollText } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function MemoAddonGate({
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
    ADDON_SLUGS.MEMO,
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading Memo…</p>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Memo"
          addonSlug={ADDON_SLUGS.MEMO}
          needsRenewal={needsRenewal}
          icon={<ScrollText className="h-5 w-5" />}
          description="Issue formal internal memos, circulars, and notices with reference numbers, distribution lists, and acknowledgement tracking."
        />
      </>
    );
  }

  return <>{children}</>;
}
