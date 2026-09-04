'use client';

import { PropertyOwnershipRecordsAll } from '../../../../../components/properties/property-ownership-records-all';
import { PropertiesOwnershipShell } from '../../../../../components/properties/properties-ownership-shell';

export default function PropertyOwnershipRecordsAllPage() {
  return (
    <PropertiesOwnershipShell
      title="All allocations"
      description="Flat list of every property–owner allocation in your portfolio."
      subNav="records"
    >
      <PropertyOwnershipRecordsAll />
    </PropertiesOwnershipShell>
  );
}
