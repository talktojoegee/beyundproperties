'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsRidersPanel } from '../../../../components/logistics/logistics-riders-panel';

export default function LogisticsRidersPage() {
  return (
    <LogisticsAddonGate title="Riders" description="Manage delivery riders.">
      <LogisticsRidersPanel />
    </LogisticsAddonGate>
  );
}
