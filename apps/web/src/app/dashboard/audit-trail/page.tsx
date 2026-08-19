'use client';

import { PropertyOwnershipAuditPanel } from '../../../components/properties/property-ownership-requests';
import { PageHeader } from '@saas/navigation';

export default function AuditTrailPage() {
  return (
    <>
      <PageHeader
        title="Audit Trail"
        description="Tenant-scoped activity log across ownership requests, approvals, allocations, and removals."
      />
      <PropertyOwnershipAuditPanel />
    </>
  );
}
