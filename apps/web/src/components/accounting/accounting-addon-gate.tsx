'use client';

import { PageHeader } from '@saas/navigation';
import { ReactNode } from 'react';

export function AccountingAddonGate({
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
  return (
    <>
      <PageHeader title={title} description={description} action={action} />
      {children}
    </>
  );
}
