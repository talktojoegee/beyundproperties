'use client';

import { PropertyOwnershipRequestsPanel } from '../../../../../components/properties/property-ownership-requests';
import { PropertiesOwnershipShell } from '../../../../../components/properties/properties-ownership-shell';

export default function PropertyAllocationPendingPage() {
  return (
    <PropertiesOwnershipShell
      title="Property Allocation"
      description="Review pending allocation and deallocation requests."
      subNav="allocation"
    >
      <PropertyOwnershipRequestsPanel pendingOnly />
    </PropertiesOwnershipShell>
  );
}
