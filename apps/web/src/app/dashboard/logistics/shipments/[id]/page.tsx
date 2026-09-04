'use client';

import { use } from 'react';
import { LogisticsAddonGate } from '../../../../../components/logistics/logistics-addon-gate';
import { LogisticsShipmentDetailPanel } from '../../../../../components/logistics/logistics-shipment-detail-panel';

export default function LogisticsShipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <LogisticsAddonGate
      title="Shipment details"
      description="View tracking history and update status."
    >
      <LogisticsShipmentDetailPanel id={id} />
    </LogisticsAddonGate>
  );
}
