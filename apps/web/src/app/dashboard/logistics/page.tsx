'use client';

import { LogisticsAddonGate } from '../../../components/logistics/logistics-addon-gate';
import { LogisticsOverviewPanel } from '../../../components/logistics/logistics-overview-panel';

export default function LogisticsDashboardPage() {
  return (
    <LogisticsAddonGate
      title="Logistics"
      description="Courier and parcel operations for your business."
    >
      <LogisticsOverviewPanel />
    </LogisticsAddonGate>
  );
}
