'use client';

import { use } from 'react';
import { LogisticsAddonGate } from '../../../../../components/logistics/logistics-addon-gate';
import { LogisticsContactDetailPanel } from '../../../../../components/logistics/logistics-contact-detail-panel';

export default function LogisticsContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <LogisticsAddonGate
      title="Contact profile"
      description="Sender or receiver details and shipment history."
    >
      <LogisticsContactDetailPanel id={id} />
    </LogisticsAddonGate>
  );
}
