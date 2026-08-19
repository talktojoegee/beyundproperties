'use client';

import { ReactNode } from 'react';
import { CrmAddonGate } from '../../../components/crm/crm-addon-gate';

export default function CrmLayout({ children }: { children: ReactNode }) {
  return <CrmAddonGate>{children}</CrmAddonGate>;
}
