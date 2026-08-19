'use client';

import { PropertyOwnershipRequestDetailPanel } from '../../../../../../components/properties/property-ownership-requests';
import { PropertiesAllocationShell } from '../../../../../../components/properties/properties-allocation-shell';
import { Button } from '@saas/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

export default function PropertyAllocationRequestDetailPage() {
  const params = useParams<{ id: string }>();

  return (
    <PropertiesAllocationShell
      title="Request details"
      description="Review allocation details, documents, and approve or decline."
      action={
        <Link href="/dashboard/properties/allocation/pending">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to approvals
          </Button>
        </Link>
      }
    >
      <PropertyOwnershipRequestDetailPanel requestId={params.id} />
    </PropertiesAllocationShell>
  );
}
