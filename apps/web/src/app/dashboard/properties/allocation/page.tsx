'use client';

import { PropertyAllocationPanel } from '../../../../components/properties/property-ownership-sections';
import { PropertiesAllocationShell } from '../../../../components/properties/properties-allocation-shell';

export default function PropertyAllocationPage() {
  return (
    <PropertiesAllocationShell
      title="Property Allocation"
      description="Submit ownership allocations for approval and track request status."
    >
      <PropertyAllocationPanel />
    </PropertiesAllocationShell>
  );
}
