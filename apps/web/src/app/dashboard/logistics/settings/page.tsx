'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsSettingsPanel } from '../../../../components/logistics/logistics-settings-panel';

export default function LogisticsSettingsPage() {
  return (
    <LogisticsAddonGate
      title="Logistics settings"
      description="Configure logistics preferences."
    >
      <LogisticsSettingsPanel />
    </LogisticsAddonGate>
  );
}
