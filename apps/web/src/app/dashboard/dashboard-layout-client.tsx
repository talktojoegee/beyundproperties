'use client';

import { DashboardShell } from '@saas/navigation';
import { ReactNode } from 'react';
import { AiAssistantButton } from '../../components/ai-assistant';

export function DashboardLayoutClient({ children }: { children: ReactNode }) {
  return (
    <>
      <DashboardShell>{children}</DashboardShell>
      <AiAssistantButton />
    </>
  );
}
