'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsCodPanel } from '../../../../components/logistics/logistics-cod-panel';

export default function LogisticsCodPage() {
  return (
    <LogisticsAddonGate
      title="COD"
      description="Cash on delivery reconciliation."
    >
      <LogisticsCodPanel />
    </LogisticsAddonGate>
  );
}
