'use client';

import { ReportsAddonGate } from '../../../components/reports/reports-addon-gate';
import { ReportsHub } from '../../../components/reports/reports-hub';

export default function ReportsPage() {
  return (
    <ReportsAddonGate
      title="Reports"
      description="Live KPIs drawn from activity across your workspace."
    >
      <ReportsHub />
    </ReportsAddonGate>
  );
}
