'use client';

import { LogisticsAddonGate } from '../../../../../components/logistics/logistics-addon-gate';
import { LogisticsCreateShipmentForm } from '../../../../../components/logistics/logistics-create-shipment-form';

export default function LogisticsCreateShipmentPage() {
  return (
    <LogisticsAddonGate
      title="Create shipment"
      description="Create a new parcel shipment."
    >
      <LogisticsCreateShipmentForm />
    </LogisticsAddonGate>
  );
}
