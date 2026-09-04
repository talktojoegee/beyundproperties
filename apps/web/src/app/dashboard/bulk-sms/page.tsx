'use client';

import { Suspense } from 'react';
import { BulkSmsShell } from '../../../components/bulk-sms/bulk-sms-shell';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';

function BulkSmsFallback() {
  return (
    <>
      <PageHeader
        title="Bulk SMS"
        description="Send SMS reminders and announcements to tenants."
      />
      <Card>
        <CardBody>
          <p className="text-sm text-slate-500">Loading…</p>
        </CardBody>
      </Card>
    </>
  );
}

export default function BulkSmsPage() {
  return (
    <Suspense fallback={<BulkSmsFallback />}>
      <BulkSmsShell />
    </Suspense>
  );
}
