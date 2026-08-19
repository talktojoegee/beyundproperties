'use client';

import { PropertyOwnersDirectory } from '../../../../components/properties/property-owners-directory';
import { PropertiesOwnersShell } from '../../../../components/properties/properties-owners-shell';

export default function PropertyOwnersPage() {
  return (
    <PropertiesOwnersShell
      title="Property Owners"
      description="Browse property owners, open profiles, and review their portfolio allocations."
    >
      <PropertyOwnersDirectory />
    </PropertiesOwnersShell>
  );
}
