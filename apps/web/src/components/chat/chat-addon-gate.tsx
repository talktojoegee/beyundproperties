'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import { MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function ChatAddonGate({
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
  const media = useAddonAccess(ADDON_SLUGS.MEDIA);
  const chat = useAddonAccess(ADDON_SLUGS.CHAT);

  if (media.isLoading || chat.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading chat…</p>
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
            description="Chat file sharing uses your Media library. Activate Media to continue."
          />
        ) : (
          <Card>
            <CardBody>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Chat requires the{' '}
                <Link
                  href="/dashboard/marketplace?q=media"
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  Media addon
                </Link>{' '}
                for file sharing. Activate or subscribe to Media first, then
                activate Chat.
              </p>
            </CardBody>
          </Card>
        )}
      </>
    );
  }

  if (!chat.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Chat"
          addonSlug={ADDON_SLUGS.CHAT}
          needsRenewal={chat.needsRenewal}
          icon={<MessageCircle className="h-5 w-5" />}
          description="Real-time team chat with groups, emoji, Media file sharing, and unread notifications."
        />
      </>
    );
  }

  return <>{children}</>;
}
