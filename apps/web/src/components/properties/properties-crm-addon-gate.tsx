'use client';

import { ReactNode } from 'react';

export function PropertiesCrmAddonGate({
  children,
}: {
  children: ReactNode;
  featureLabel?: string;
}) {
  return <>{children}</>;
}
