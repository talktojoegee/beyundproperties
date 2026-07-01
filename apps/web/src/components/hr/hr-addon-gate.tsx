'use client';

import { useHasHrAddon } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import Link from 'next/link';
import { ReactNode } from 'react';

export function HrAddonGate({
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
  const { hasHr, isLoading } = useHasHrAddon();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading HR…</p>
      </div>
    );
  }

  if (!hasHr) {
    return (
      <>
        <PageHeader title={title} description={description} />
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
              from the marketplace to manage employees and departments.
            </p>
          </CardBody>
        </Card>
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
