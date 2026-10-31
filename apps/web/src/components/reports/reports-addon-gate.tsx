'use client';

import { ReactNode } from 'react';

export function ReportsAddonGate({
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return <>{children}</>;
}
