'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsZonesPanel } from '../../../../components/logistics/logistics-zones-panel';

export default function LogisticsZonesPage() {
  return (
    <LogisticsAddonGate title="Zones" description="Manage delivery zones.">
      <LogisticsZonesPanel />
    </LogisticsAddonGate>
  );
}
