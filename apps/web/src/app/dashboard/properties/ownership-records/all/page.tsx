'use client';

import { PropertyOwnershipRecordsAll } from '../../../../../components/properties/property-ownership-records-all';
import { PropertiesRecordsShell } from '../../../../../components/properties/properties-records-shell';

export default function PropertyOwnershipRecordsAllPage() {
  return (
    <PropertiesRecordsShell
      title="All allocations"
      description="Flat list of every property–owner allocation in your portfolio."
    >
      <PropertyOwnershipRecordsAll />
    </PropertiesRecordsShell>
  );
}
