'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsRunsPanel } from '../../../../components/logistics/logistics-runs-panel';

export default function LogisticsRunsPage() {
  return (
    <LogisticsAddonGate
      title="Delivery runs"
      description="Manage delivery runs."
    >
      <LogisticsRunsPanel />
    </LogisticsAddonGate>
  );
}
