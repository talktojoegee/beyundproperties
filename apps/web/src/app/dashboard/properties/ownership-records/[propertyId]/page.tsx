'use client';

import { use } from 'react';
import { PropertyOwnershipPropertyDetail } from '../../../../../components/properties/property-ownership-property-detail';
import { PropertiesRecordsShell } from '../../../../../components/properties/properties-records-shell';

export default function PropertyOwnershipRecordDetailPage({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}) {
  const { propertyId } = use(params);

  return (
    <PropertiesRecordsShell
      title="Property ownership"
      description="Ownership breakdown for this property with approval-gated removal requests."
    >
      <PropertyOwnershipPropertyDetail propertyId={propertyId} />
    </PropertiesRecordsShell>
  );
}
