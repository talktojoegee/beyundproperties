'use client';

import { ReactNode } from 'react';
import { WorkflowAddonGate } from '../../../components/workflow';

export default function WorkflowLayout({ children }: { children: ReactNode }) {
  return <WorkflowAddonGate>{children}</WorkflowAddonGate>;
}
