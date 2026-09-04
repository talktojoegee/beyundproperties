'use client';

import { PageHeader } from '@saas/navigation';
import { TenantAuditTrailPanel } from '../../../components/audit/tenant-audit-trail-panel';

export default function AuditTrailPage() {
  return (
    <>
      <PageHeader
        title="Audit Trail"
        description="Tenant-wide activity log with filters and exportable reports for compliance and review."
      />
      <TenantAuditTrailPanel />
    </>
  );
}
