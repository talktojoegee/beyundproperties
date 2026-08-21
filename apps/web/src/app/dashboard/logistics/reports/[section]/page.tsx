'use client';

import { use } from 'react';
import { LogisticsAddonGate } from '../../../../../components/logistics/logistics-addon-gate';
import { LogisticsReportsPanel } from '../../../../../components/logistics/logistics-reports-panel';

export default function LogisticsReportSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = use(params);
  const allowed = ['revenue', 'commissions', 'cod'] as const;
  const resolved = allowed.includes(section as (typeof allowed)[number])
    ? (section as (typeof allowed)[number])
    : 'operations';

  return (
    <LogisticsAddonGate
      title="Logistics reports"
      description="Operations and finance reports."
    >
      <LogisticsReportsPanel section={resolved} />
    </LogisticsAddonGate>
  );
}
