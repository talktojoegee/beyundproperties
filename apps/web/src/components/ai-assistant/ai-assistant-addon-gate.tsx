'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Sparkles } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function AiAssistantAddonGate({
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
  const { hasAccess, needsRenewal, isLoading } = useAddonAccess(
    ADDON_SLUGS.AI_ASSISTANT,
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading AI assistant…</p>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <>
        <PageHeader
          title={title ?? 'AI Assistant'}
          description={
            description ??
            'Secure, tenant-aware AI for search, summaries, reports, and workflow assistance.'
          }
          action={action}
        />
        <AddonSubscriptionPrompt
          name="AI Assistant"
          addonSlug={ADDON_SLUGS.AI_ASSISTANT}
          needsRenewal={needsRenewal}
          icon={<Sparkles className="h-5 w-5" />}
          description="Ask questions, search records, summarize workflows, and generate permission-aware briefings without bypassing your existing roles."
        />
      </>
    );
  }

  return children;
}
