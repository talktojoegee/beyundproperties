'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import { Calendar } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function LeaveAddonGate({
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
  const hr = useAddonAccess(ADDON_SLUGS.HR);
  const leave = useAddonAccess(ADDON_SLUGS.LEAVE);

  if (hr.isLoading || leave.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading leave management…</p>
      </div>
    );
  }

  if (!hr.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        {hr.needsRenewal ? (
          <AddonSubscriptionPrompt
            name="HR"
            addonSlug={ADDON_SLUGS.HR}
            needsRenewal
            description="Leave management builds on your employee directory."
          />
        ) : (
          <Card>
            <CardBody>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Install the free{' '}
                <Link
                  href="/dashboard/marketplace"
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  HR addon
                </Link>{' '}
                first — leave management builds on your employee directory.
              </p>
            </CardBody>
          </Card>
        )}
      </>
    );
  }

  if (!leave.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Leave Management"
          addonSlug={ADDON_SLUGS.LEAVE}
          needsRenewal={leave.needsRenewal}
          icon={<Calendar className="h-5 w-5" />}
          description="Submit leave applications, track balances, and run approval workflows. This paid add-on connects to your HR employee records."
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
