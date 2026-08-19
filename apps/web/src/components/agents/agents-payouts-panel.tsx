'use client';

import {
  useCreatePropertyAgentPayout,
  useMarkPropertyAgentPayoutPaid,
  usePropertyAgentCommissions,
  usePropertyAgentPayouts,
  usePropertyAgentsAll,
} from '@saas/hooks';
import { AGENT_PAYOUT_STATUSES } from '@saas/constants';
import {
  Button,
  EmptyRow,
  Dialog,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AgentStatusBadge, formatAgentMoney } from './agents-shared';

export function AgentsPayoutsPanel() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [agentId, setAgentId] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const limit = 20;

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
    <>
      <div className="mb-4 flex flex-wrap items-end gap-3">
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

      <Table>
        <thead>
          <tr>
            <SerialTh />
            <Th>Reference</Th>
            <Th>Agent</Th>
            <Th>Commissions</Th>
            <Th>Total</Th>
            <Th>Status</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <EmptyRow colSpan={7} message="Loading payouts…" />
          ) : !data?.data.length ? (
            <EmptyRow colSpan={7} message="No payouts yet." />
          ) : (
            data.data.map((row, index) => (
              <tr key={row.id}>
                <SerialTd index={index} page={page} limit={limit} />
                <Td className="font-medium">{row.reference}</Td>
                <Td>{row.agentName}</Td>
                <Td>{row.commissionCount ?? '—'}</Td>
                <Td>{formatAgentMoney(row.totalAmount)}</Td>
                <Td>
                  <AgentStatusBadge status={row.status} />
                </Td>
                <Td className="text-right">
                  {row.status === 'draft' ? (
                    <Button
                      size="sm"
                      onClick={() => markPaid.mutate(row.id)}
                      disabled={markPaid.isPending}
                    >
                      Mark paid
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-500">
                      {row.paidAt
                        ? new Date(row.paidAt).toLocaleDateString()
                        : '—'}
                    </span>
                  )}
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>

      {data?.meta ? (
        <div className="mt-4">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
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
                    <li key={row.id} className="flex items-center gap-3 px-3 py-2">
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
            disabled={
              !agentId || !selectedIds.length || createPayout.isPending
            }
          >
            Create payout
          </Button>
        </div>
      </Dialog>
    </>
  );
}
