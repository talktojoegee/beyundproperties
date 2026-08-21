'use client';

import { PropertyOwnershipRequestDetailPanel } from '../../../../../../components/properties/property-ownership-requests';
import { PropertiesOwnershipShell } from '../../../../../../components/properties/properties-ownership-shell';
import { Button } from '@saas/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

export default function PropertyAllocationRequestDetailPage() {
  const params = useParams<{ id: string }>();

  return (
    <PropertiesOwnershipShell
      title="Request details"
      description="Review allocation details, documents, and approve or decline."
      subNav="allocation"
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
    </PropertiesOwnershipShell>
  );
}
