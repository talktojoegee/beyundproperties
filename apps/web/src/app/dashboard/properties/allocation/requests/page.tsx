'use client';

import { PropertyOwnershipRequestsPanel } from '../../../../../components/properties/property-ownership-requests';
import { PropertiesAllocationShell } from '../../../../../components/properties/properties-allocation-shell';

export default function PropertyAllocationRequestsPage() {
  return (
    <PropertiesAllocationShell
      title="Property Allocation"
      description="All submitted ownership change requests and their approval status."
    >
      <PropertyOwnershipRequestsPanel />
    </PropertiesAllocationShell>
  );
}
