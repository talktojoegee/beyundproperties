'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsCommissionsPanel } from '../../../../components/logistics/logistics-commissions-panel';

export default function LogisticsCommissionsPage() {
  return (
    <LogisticsAddonGate
      title="Commissions"
      description="Rider delivery commissions."
    >
      <LogisticsCommissionsPanel />
    </LogisticsAddonGate>
  );
}
