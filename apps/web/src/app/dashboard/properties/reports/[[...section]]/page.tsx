'use client';

import { REPORTS_NAV_OPERATIONS } from '@saas/constants';
import { use } from 'react';
import { PropertiesSubsectionPage } from '../../../../../components/properties/properties-subsection-page';
import { PropertyReportsAddonGate } from '../../../../../components/properties/property-reports-addon-gate';

const BASE_HREF = '/properties/reports';

export default function ReportsSectionPage({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section } = use(params);

  return (
    <PropertiesSubsectionPage
      navItems={REPORTS_NAV_OPERATIONS}
      baseHref={BASE_HREF}
      sectionPath={section?.join('/') ?? ''}
      groupDescription="Portfolio performance, occupancy, income, maintenance, and valuation reports."
      Gate={PropertyReportsAddonGate}
    />
  );
}
