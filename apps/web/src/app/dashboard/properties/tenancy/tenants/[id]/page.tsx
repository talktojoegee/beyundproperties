'use client';

import { use } from 'react';
import { PropertiesTenancyShell } from '../../../../../../components/properties/properties-tenancy-shell';
import { TenantProfileView } from '../../../../../../components/properties/tenancy/tenant-profile-view';

export default function TenantProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <PropertiesTenancyShell
      title="Tenant profile"
      description="Registration details, references, and lease history."
    >
      <TenantProfileView tenantId={id} />
    </PropertiesTenancyShell>
  );
}
