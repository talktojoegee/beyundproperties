'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import { CreditCard } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';

export function PayrollAddonGate({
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
  const payroll = useAddonAccess(ADDON_SLUGS.PAYROLL);

  if (hr.isLoading || payroll.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading payroll…</p>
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
            description="Payroll uses your employee directory and salary records."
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
                first — payroll uses your employee directory and salary records.
              </p>
            </CardBody>
          </Card>
        )}
      </>
    );
  }

  if (!payroll.hasAccess) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <AddonSubscriptionPrompt
          name="Payroll"
          addonSlug={ADDON_SLUGS.PAYROLL}
          needsRenewal={payroll.needsRenewal}
          icon={<CreditCard className="h-5 w-5" />}
          description="Run Nigeria-compliant PAYE payroll with NTA 2026 tax bands, statutory deductions, and payslip generation."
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
