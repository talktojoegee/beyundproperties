'use client';

import {
  useAgentsStats,
  useApprovePropertyAgentCommission,
  usePropertyAgentCommissions,
  useVoidPropertyAgentCommission,
} from '@saas/hooks';
import { AGENT_COMMISSION_STATUSES } from '@saas/constants';
import { Pagination, SearchableSelect } from '@saas/ui';
import { Banknote } from 'lucide-react';
import { useState } from 'react';
import { AgentCommissionCard } from './agent-commission-card';
import { formatAgentMoney } from './agents-shared';
import { AgentsCommissionsStatCards } from './agents-section-stat-cards';

export function AgentsCommissionsPanel() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const limit = 12;

  const { data, isLoading } = usePropertyAgentCommissions({
    page,
    limit,
    status: status || undefined,
  });
  const approve = useApprovePropertyAgentCommission();
  const voidCommission = useVoidPropertyAgentCommission();
  const { data: stats, isPending: statsPending } = useAgentsStats();

  const commissions = data?.data ?? [];

  function selectStatus(next: string) {
    setStatus(next);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <AgentsCommissionsStatCards
        stats={stats}
        loading={statsPending && !stats}
        activeFilter={status}
        onFilterChange={selectStatus}
        formatMoney={(value) => formatAgentMoney(value)}
      />
      <div className="w-44">
        <SearchableSelect
          label="Status"
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={[
            { value: '', label: 'All' },
            ...AGENT_COMMISSION_STATUSES.map((item) => ({
              value: item.value,
              label: item.label,
            })),
          ]}
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-56 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : !commissions.length ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/30">
          <Banknote className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-4 text-base font-medium text-slate-700 dark:text-slate-200">
            No commissions yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Assign agents to listings and accrue commissions on payment or sale.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {commissions.map((row) => (
            <AgentCommissionCard
              key={row.id}
              commission={row}
              onApprove={
                row.status === 'accrued'
                  ? () => approve.mutate(row.id)
                  : undefined
              }
              onVoid={
                row.status === 'accrued' || row.status === 'approved'
                  ? () => voidCommission.mutate(row.id)
                  : undefined
              }
              approving={approve.isPending}
              voiding={voidCommission.isPending}
            />
          ))}
        </div>
      )}

      {data?.meta && data.meta.totalPages > 1 ? (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
