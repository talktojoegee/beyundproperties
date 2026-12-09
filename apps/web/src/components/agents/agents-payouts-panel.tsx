'use client';

import {
  useAgentsStats,
  useCreatePropertyAgentPayout,
  useMarkPropertyAgentPayoutPaid,
  usePropertyAgentCommissions,
  usePropertyAgentPayouts,
  usePropertyAgentsAll,
} from '@saas/hooks';
import { AGENT_PAYOUT_STATUSES } from '@saas/constants';
import { Button, Dialog, Pagination, SearchableSelect } from '@saas/ui';
import { Plus, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AgentPayoutCard } from './agent-payout-card';
import { formatAgentMoney } from './agents-shared';
import { AgentsPayoutsStatCards } from './agents-section-stat-cards';

export function AgentsPayoutsPanel() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [agentId, setAgentId] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const limit = 12;

  const { data, isLoading } = usePropertyAgentPayouts({
    page,
    limit,
    status: status || undefined,
  });
  const { data: agents } = usePropertyAgentsAll();
  const { data: approvedCommissions } = usePropertyAgentCommissions(
    { page: 1, limit: 100, agentId: agentId || undefined, status: 'approved' },
    Boolean(agentId),
  );
  const createPayout = useCreatePropertyAgentPayout();
  const markPaid = useMarkPropertyAgentPayoutPaid();
  const { data: stats, isPending: statsPending } = useAgentsStats();

  function selectStatus(next: string) {
    setStatus(next);
    setPage(1);
  }

  const approvedForAgent = useMemo(
    () =>
      (approvedCommissions?.data ?? []).filter(
        (row) => !row.payoutId && row.agentId === agentId,
      ),
    [approvedCommissions, agentId],
  );

  const selectedTotal = useMemo(
    () =>
      approvedForAgent
        .filter((row) => selectedIds.includes(row.id))
        .reduce((sum, row) => sum + Number(row.commissionAmount), 0),
    [approvedForAgent, selectedIds],
  );

  async function handleCreatePayout() {
    await createPayout.mutateAsync({
      agentId,
      commissionIds: selectedIds,
    });
    setDialogOpen(false);
    setAgentId('');
    setSelectedIds([]);
  }

  return (
    <div className="space-y-6">
      <AgentsPayoutsStatCards
        stats={stats}
        loading={statsPending && !stats}
        activeFilter={status}
        onFilterChange={selectStatus}
        formatMoney={(value) => formatAgentMoney(value)}
      />
      <div className="flex flex-wrap items-end gap-3">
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
              ...AGENT_PAYOUT_STATUSES.map((item) => ({
                value: item.value,
                label: item.label,
              })),
            ]}
          />
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create payout
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-52 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : !data?.data.length ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/30">
          <Wallet className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-4 text-base font-medium text-slate-700 dark:text-slate-200">
            No payouts yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Batch approved commissions into payout runs and mark them as paid.
          </p>
          <Button className="mt-6" onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create payout
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.data.map((row) => (
            <AgentPayoutCard
              key={row.id}
              payout={row}
              onMarkPaid={
                row.status === 'draft'
                  ? () => markPaid.mutate(row.id)
                  : undefined
              }
              markingPaid={markPaid.isPending}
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

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Create payout batch"
        size="lg"
      >
        <div className="space-y-4">
          <SearchableSelect
            label="Agent"
            value={agentId}
            onChange={(value) => {
              setAgentId(value);
              setSelectedIds([]);
            }}
            options={(agents ?? []).map((agent) => ({
              value: agent.id,
              label: agent.fullName,
            }))}
          />

          {agentId ? (
            <div className="rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="border-b border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700">
                Approved commissions
              </div>
              {approvedForAgent.length ? (
                <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                  {approvedForAgent.map((row) => (
                    <li
                      key={row.id}
                      className="flex items-center gap-3 px-3 py-2"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(row.id)}
                        onChange={(event) => {
                          setSelectedIds((prev) =>
                            event.target.checked
                              ? [...prev, row.id]
                              : prev.filter((id) => id !== row.id),
                          );
                        }}
                      />
                      <div className="flex-1 text-sm">
                        <div className="font-medium">{row.reference}</div>
                        <div className="text-slate-500">
                          {row.description ?? row.listingTitle ?? 'Commission'}
                        </div>
                      </div>
                      <div className="font-medium">
                        {formatAgentMoney(row.commissionAmount)}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-3 py-4 text-sm text-slate-500">
                  No approved commissions for this agent.
                </p>
              )}
            </div>
          ) : null}

          {selectedIds.length ? (
            <p className="text-sm font-medium text-brand-700">
              Payout total: {formatAgentMoney(selectedTotal)}
            </p>
          ) : null}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleCreatePayout}
            disabled={!agentId || !selectedIds.length || createPayout.isPending}
          >
            Create payout
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
