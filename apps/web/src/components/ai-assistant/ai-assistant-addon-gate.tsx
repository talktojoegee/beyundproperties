'use client';

import { ReactNode } from 'react';

export function AiAssistantAddonGate({
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return <>{children}</>;
}
