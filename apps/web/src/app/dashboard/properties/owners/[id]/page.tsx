'use client';

import { use } from 'react';
import { PropertyOwnerProfileView } from '../../../../../components/properties/property-owner-profile-view';
import { PropertiesOwnersShell } from '../../../../../components/properties/properties-owners-shell';

export default function PropertyOwnerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <PropertiesOwnersShell
      title="Owner profile"
      description="View owner details, owned properties, and linked CRM information."
    >
      <PropertyOwnerProfileView ownerId={id} />
    </PropertiesOwnersShell>
  );
}
