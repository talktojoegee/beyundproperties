'use client';

import { use } from 'react';
import { PropertyOwnershipPropertyDetail } from '../../../../../components/properties/property-ownership-property-detail';
import { PropertiesOwnershipShell } from '../../../../../components/properties/properties-ownership-shell';

export default function PropertyOwnershipRecordDetailPage({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}) {
  const { propertyId } = use(params);

  return (
    <PropertiesOwnershipShell
      title="Property ownership"
      description="Ownership breakdown for this property with approval-gated removal requests."
      subNav="records"
    >
      <PropertyOwnershipPropertyDetail propertyId={propertyId} />
    </PropertiesOwnershipShell>
  );
}
