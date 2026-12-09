'use client';

import { ReactNode } from 'react';
import { TenantPortalShell } from '../../../components/tenant-portal/portal-shell';

export default function TenantPortalSessionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <TenantPortalShell>{children}</TenantPortalShell>;
}
