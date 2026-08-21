'use client';

import { PropertyAllocationPanel } from '../../../../components/properties/property-ownership-sections';
import { PropertiesOwnershipShell } from '../../../../components/properties/properties-ownership-shell';

export default function PropertyAllocationPage() {
  return (
    <PropertiesOwnershipShell
      title="Property Allocation"
      description="Submit ownership allocations for approval and track request status."
      subNav="allocation"
    >
      <PropertyAllocationPanel />
    </PropertiesOwnershipShell>
  );
}
