'use client';

import { PropertyOwnershipRecordsGrouped } from '../../../../components/properties/property-ownership-records-grouped';
import { PropertiesOwnershipShell } from '../../../../components/properties/properties-ownership-shell';

export default function PropertyOwnershipRecordsPage() {
  return (
    <PropertiesOwnershipShell
      title="Ownership Records"
      description="Review ownership grouped by property. Open a property to manage allocations and request approved removals."
      subNav="records"
    >
      <PropertyOwnershipRecordsGrouped />
    </PropertiesOwnershipShell>
  );
}
