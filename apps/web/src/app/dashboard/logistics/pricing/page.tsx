'use client';

import { LogisticsAddonGate } from '../../../../components/logistics/logistics-addon-gate';
import { LogisticsPricingPanel } from '../../../../components/logistics/logistics-pricing-panel';

export default function LogisticsPricingPage() {
  return (
    <LogisticsAddonGate title="Pricing" description="Delivery pricing rules.">
      <LogisticsPricingPanel />
    </LogisticsAddonGate>
  );
}
