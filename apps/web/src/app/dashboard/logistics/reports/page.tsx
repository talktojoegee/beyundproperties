'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsReportsPanel } from '../../../../components/logistics/logistics-reports-panel';

export default function LogisticsReportsPage() {
  return (
    <LogisticsAddonGate
      title="Logistics reports"
      description="Operations and finance reports."
    >
      <LogisticsReportsPanel section="operations" />
    </LogisticsAddonGate>
  );
}
