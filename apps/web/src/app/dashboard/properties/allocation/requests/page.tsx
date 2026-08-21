'use client';

import { PropertyOwnershipRequestsPanel } from '../../../../../components/properties/property-ownership-requests';
import { PropertiesOwnershipShell } from '../../../../../components/properties/properties-ownership-shell';

export default function PropertyAllocationRequestsPage() {
  return (
    <PropertiesOwnershipShell
      title="Property Allocation"
      description="All submitted ownership change requests and their approval status."
      subNav="allocation"
    >
      <PropertyOwnershipRequestsPanel />
    </PropertiesOwnershipShell>
  );
}
