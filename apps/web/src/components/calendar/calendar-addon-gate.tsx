'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { CalendarDays } from 'lucide-react';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function CalendarAddonGate({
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
    hasAccess: hasCalendar,
    needsRenewal,
    isLoading,
  } = useAddonAccess(ADDON_SLUGS.CALENDAR);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading calendar…</p>
      </div>
    );
  }

  if (!hasCalendar) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Calendar"
          addonSlug={ADDON_SLUGS.CALENDAR}
          needsRenewal={needsRenewal}
          icon={<CalendarDays className="h-5 w-5" />}
          description="Plan events, set reminders, and share schedules across your property team."
        />
      </>
    );
  }

  return <>{children}</>;
}
