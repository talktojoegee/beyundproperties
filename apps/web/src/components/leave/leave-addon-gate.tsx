'use client';

import { useHasHrAddon, useHasLeaveAddon } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Badge, Button, Card, CardBody } from '@saas/ui';
import { Calendar } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';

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
  const { hasHr, isLoading: hrLoading } = useHasHrAddon();
  const { hasLeave, isLoading: leaveLoading } = useHasLeaveAddon();

  if (hrLoading || leaveLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading leave management…</p>
      </div>
    );
  }

  if (!hasHr) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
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
      </>
    );
  }

  if (!hasLeave) {
    return (
      <>
        <PageHeader title={title} description={description} action={action} />
        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    Leave Management
                  </h3>
                  <Badge tone="amber">Premium</Badge>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Submit leave applications, track balances, and run approval
                  workflows. This paid add-on connects to your HR employee
                  records.
                </p>
              </div>
            </div>
            <Link href="/dashboard/marketplace">
              <Button>Get Leave Management from marketplace</Button>
            </Link>
          </CardBody>
        </Card>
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
