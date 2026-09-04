'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import { Sparkles } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function ContentCreatorAddonGate({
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
  const media = useAddonAccess(ADDON_SLUGS.MEDIA);
  const contentCreator = useAddonAccess(ADDON_SLUGS.CONTENT_CREATOR);

  if (media.isLoading || contentCreator.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">
          Loading Content Creator Suite…
        </p>
      </div>
    );
  }

  if (!media.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        {media.needsRenewal ? (
          <AddonSubscriptionPrompt
            name="Media"
            addonSlug={ADDON_SLUGS.MEDIA}
            needsRenewal
            description="Content Creator Suite uses the Media addon for asset storage."
          />
        ) : (
          <Card>
            <CardBody>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Install the{' '}
                <Link
                  href="/dashboard/marketplace"
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  Media addon
                </Link>{' '}
                first — Content Creator Suite stores assets in your media
                library.
              </p>
            </CardBody>
          </Card>
        )}
      </>
    );
  }

  if (!contentCreator.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Content Creator Suite"
          addonSlug={ADDON_SLUGS.CONTENT_CREATOR}
          needsRenewal={contentCreator.needsRenewal}
          icon={<Sparkles className="h-5 w-5" />}
          description="Create once, adapt intelligently, and publish everywhere with AI-assisted workflows."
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
