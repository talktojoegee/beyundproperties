'use client';

import { useLeaveBalances } from '@saas/hooks';
import { LeaveAddonGate } from '../../../../components/leave/leave-addon-gate';
import { LeaveBalancesTable } from '../../../../components/leave/leave-balances-table';

export default function LeaveBalancesPage() {
  const { data: balances, isLoading } = useLeaveBalances(true);

  return (
    <LeaveAddonGate
      title="Leave balances"
      description="Allocated and remaining leave by employee — expand a row to see breakdown by leave type"
    >
      <LeaveBalancesTable balances={balances ?? []} isLoading={isLoading} />
    </LeaveAddonGate>
  );
}
