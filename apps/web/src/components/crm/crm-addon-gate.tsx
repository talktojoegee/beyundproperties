'use client';

import { ReactNode } from 'react';

export function CrmAddonGate({
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  return <>{children}</>;
}
