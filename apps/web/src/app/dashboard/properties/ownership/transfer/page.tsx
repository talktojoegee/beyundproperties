'use client';

import { PropertyOwnershipTransferPanel } from '../../../../../components/properties/property-ownership-sections';
import { PropertiesOwnershipShell } from '../../../../../components/properties/properties-ownership-shell';

export default function PropertyOwnershipTransferPage() {
  return (
    <PropertiesOwnershipShell
      title="Transfer of Ownership"
      description="Move ownership shares between owners on a property."
    >
      <PropertyOwnershipTransferPanel />
    </PropertiesOwnershipShell>
  );
}
