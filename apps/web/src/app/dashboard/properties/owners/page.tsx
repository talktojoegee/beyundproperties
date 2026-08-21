'use client';

import { PropertyOwnersDirectory } from '../../../../components/properties/property-owners-directory';
import { PropertiesOwnershipShell } from '../../../../components/properties/properties-ownership-shell';

export default function PropertyOwnersPage() {
  return (
    <PropertiesOwnershipShell
      title="Property Owners"
      description="Browse property owners, open profiles, and review their portfolio allocations."
    >
      <PropertyOwnersDirectory />
    </PropertiesOwnershipShell>
  );
}
