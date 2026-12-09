'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { BarChart3 } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function ReportsAddonGate({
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
    ADDON_SLUGS.REPORTS,
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading reports…</p>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Reports"
          addonSlug={ADDON_SLUGS.REPORTS}
          needsRenewal={needsRenewal}
          icon={<BarChart3 className="h-5 w-5" />}
          description="Install this free addon for date-ranged KPIs, charts, module filters, and PDF/Excel board packs across your active workspace modules."
        />
      </>
    );
  }

  return <>{children}</>;
}
