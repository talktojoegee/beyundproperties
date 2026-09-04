'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsHubsPanel } from '../../../../components/logistics/logistics-hubs-panel';

export default function LogisticsHubsPage() {
  return (
    <LogisticsAddonGate title="Hubs" description="Manage logistics hubs.">
      <LogisticsHubsPanel />
    </LogisticsAddonGate>
  );
}
