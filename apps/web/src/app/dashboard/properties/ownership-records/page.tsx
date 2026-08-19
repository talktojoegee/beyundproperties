'use client';

import { PropertyOwnershipRecordsGrouped } from '../../../../components/properties/property-ownership-records-grouped';
import { PropertiesRecordsShell } from '../../../../components/properties/properties-records-shell';

export default function PropertyOwnershipRecordsPage() {
  return (
    <PropertiesRecordsShell
      title="Ownership Records"
      description="Review ownership grouped by property. Open a property to manage allocations and request approved removals."
    >
      <PropertyOwnershipRecordsGrouped />
    </PropertiesRecordsShell>
  );
}
