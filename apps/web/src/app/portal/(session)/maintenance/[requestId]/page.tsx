'use client';

import { useParams } from 'next/navigation';
import { TenantPortalMaintenanceDetail } from '../../../../../components/tenant-portal/portal-maintenance-detail';

export default function TenantPortalMaintenanceDetailRoute() {
  const params = useParams<{ requestId: string }>();
  return <TenantPortalMaintenanceDetail requestId={params.requestId} />;
}
