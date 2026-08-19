'use client';

import { PropertyOwnershipOverviewPanel } from '../../../../components/properties/property-ownership-sections';
import { PropertiesOwnershipShell } from '../../../../components/properties/properties-ownership-shell';

export default function PropertyOwnershipOverviewPage() {
  return (
    <PropertiesOwnershipShell
      title="Ownership & Allocation"
      description="Property owners, allocation, transfers, and co-ownership records."
    >
      <PropertyOwnershipOverviewPanel />
    </PropertiesOwnershipShell>
  );
}
