'use client';

import { use } from 'react';
import { LogisticsAddonGate } from '../../../../../components/logistics/logistics-addon-gate';
import { LogisticsRiderDetailPanel } from '../../../../../components/logistics/logistics-rider-detail-panel';

export default function LogisticsRiderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <LogisticsAddonGate
      title="Rider profile"
      description="Assignments, commissions, and COD remittance for this rider."
    >
      <LogisticsRiderDetailPanel id={id} />
    </LogisticsAddonGate>
  );
}
