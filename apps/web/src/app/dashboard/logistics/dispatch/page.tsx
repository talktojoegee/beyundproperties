'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsDispatchPanel } from '../../../../components/logistics/logistics-dispatch-panel';

export default function LogisticsDispatchPage() {
  return (
    <LogisticsAddonGate
      title="Dispatch"
      description="Dispatch board and delivery queue."
    >
      <LogisticsDispatchPanel />
    </LogisticsAddonGate>
  );
}
