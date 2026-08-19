'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { GitBranch } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function WorkflowAddonGate({
  title,
  description,
  children,
  action,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const {
    hasAccess,
    needsRenewal,
    isLoading,
  } = useAddonAccess(ADDON_SLUGS.WORKFLOW);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading workflows…</p>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <>
        <PageHeader
          title={title ?? 'Workflow & Approvals'}
          description={
            description ??
            'Multi-step authorization with audit trails and authorization limits.'
          }
          action={action}
        />
        <AddonSubscriptionPrompt
          name="Workflow & Approvals"
          addonSlug={ADDON_SLUGS.WORKFLOW}
          needsRenewal={needsRenewal}
          icon={<GitBranch className="h-5 w-5" />}
          description="Route purchase requisitions, expense claims, payment requests, and general requests through configurable approval chains with full audit history."
        />
      </>
    );
  }

  if (!title) {
    return <>{children}</>;
  }

  return (
    <>
      <PageHeader title={title} description={description} action={action} />
      {children}
    </>
  );
}
