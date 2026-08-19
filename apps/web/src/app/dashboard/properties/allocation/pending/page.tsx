'use client';

import { PropertyOwnershipRequestsPanel } from '../../../../../components/properties/property-ownership-requests';
import { PropertiesAllocationShell } from '../../../../../components/properties/properties-allocation-shell';

export default function PropertyAllocationPendingPage() {
  return (
    <PropertiesAllocationShell
      title="Property Allocation"
      description="Review pending allocation and deallocation requests."
    >
      <PropertyOwnershipRequestsPanel pendingOnly />
    </PropertiesAllocationShell>
  );
}
