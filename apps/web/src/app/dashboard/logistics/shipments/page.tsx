'use client';

import { Suspense } from 'react';
import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsShipmentsPanel } from '../../../../components/logistics/logistics-shipments-panel';

export default function LogisticsShipmentsPage() {
  return (
    <LogisticsAddonGate
      title="Shipments"
      description="Manage parcel shipments."
    >
      <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
        <LogisticsShipmentsPanel />
      </Suspense>
    </LogisticsAddonGate>
  );
}
