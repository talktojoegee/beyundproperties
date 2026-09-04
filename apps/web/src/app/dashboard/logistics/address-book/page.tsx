'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsAddressBookPanel } from '../../../../components/logistics/logistics-address-book-panel';

export default function LogisticsAddressBookPage() {
  return (
    <LogisticsAddonGate
      title="Address book"
      description="Manage saved senders and receivers."
    >
      <LogisticsAddressBookPanel />
    </LogisticsAddonGate>
  );
}
