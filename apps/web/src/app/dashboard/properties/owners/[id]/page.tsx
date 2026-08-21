'use client';

import { use } from 'react';
import { PropertyOwnerProfileView } from '../../../../../components/properties/property-owner-profile-view';
import { PropertiesOwnershipShell } from '../../../../../components/properties/properties-ownership-shell';

export default function PropertyOwnerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <PropertiesOwnershipShell
      title="Owner profile"
      description="View owner details, owned properties, and linked CRM information."
    >
      <PropertyOwnerProfileView ownerId={id} />
    </PropertiesOwnershipShell>
  );
}
