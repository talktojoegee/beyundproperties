'use client';

import { PropertyCoOwnershipPanel } from '../../../../../components/properties/property-co-ownership-panel';
import { PropertiesOwnershipShell } from '../../../../../components/properties/properties-ownership-shell';

export default function PropertyCoOwnershipPage() {
  return (
    <PropertiesOwnershipShell
      title="Co-ownership / Joint Ownership"
      description="Properties shared by multiple owners and their percentage breakdown."
    >
      <PropertyCoOwnershipPanel />
    </PropertiesOwnershipShell>
  );
}
