'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { FolderKanban } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function ProjectsAddonGate({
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
    hasAccess: hasProjects,
    needsRenewal,
    isLoading,
  } = useAddonAccess(ADDON_SLUGS.PROJECTS);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading projects…</p>
      </div>
    );
  }

  if (!hasProjects) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Projects"
          addonSlug={ADDON_SLUGS.PROJECTS}
          needsRenewal={needsRenewal}
          icon={<FolderKanban className="h-5 w-5" />}
          description="Plan renovations, maintenance, and handovers with milestones, task boards, team assignments, and progress tracking."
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
