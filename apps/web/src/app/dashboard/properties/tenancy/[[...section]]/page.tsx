'use client';

import { TENANCY_NAV_OPERATIONS } from '@saas/constants';
import { use } from 'react';
import { PropertiesSubsectionPage } from '../../../../../components/properties/properties-subsection-page';

const BASE_HREF = '/properties/tenancy';

export default function TenancySectionPage({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section } = use(params);

  return (
    <PropertiesSubsectionPage
      navItems={TENANCY_NAV_OPERATIONS}
      baseHref={BASE_HREF}
      sectionPath={section?.join('/') ?? ''}
      groupDescription="Tenants, leases, occupancy, move-in/out, renewals, and notices."
      requiresCrm
      crmFeatureLabel="Tenancy & Occupancy"
    />
  );
}
