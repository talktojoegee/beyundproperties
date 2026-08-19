'use client';

import {
  useApprovePropertyAgentCommission,
  usePropertyAgentCommissions,
  useVoidPropertyAgentCommission,
} from '@saas/hooks';
import { AGENT_COMMISSION_STATUSES } from '@saas/constants';
import {
  Button,
  EmptyRow,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { useState } from 'react';
import {
  AgentStatusBadge,
  formatAgentMoney,
  formatCommissionTerms,
} from './agents-shared';

export function AgentsCommissionsPanel() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const limit = 20;

  const { data, isLoading } = usePropertyAgentCommissions({
    page,
    limit,
    status: status || undefined,
  });
  const approve = useApprovePropertyAgentCommission();
  const voidCommission = useVoidPropertyAgentCommission();

  return (
    <>
      <div className="mb-4 w-44">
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

      <Table>
        <thead>
          <tr>
            <SerialTh />
            <Th>Reference</Th>
            <Th>Agent</Th>
            <Th>Deal</Th>
            <Th>Base</Th>
            <Th>Rate / flat</Th>
            <Th>Commission</Th>
            <Th>Status</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <EmptyRow colSpan={9} message="Loading commissions…" />
          ) : !data?.data.length ? (
            <EmptyRow
              colSpan={9}
              message="No commissions yet. Assign agents to listings and accrue on payment or sale."
            />
          ) : (
            data.data.map((row, index) => (
              <tr key={row.id}>
                <SerialTd index={index} page={page} limit={limit} />
                <Td className="font-medium">{row.reference}</Td>
                <Td>{row.agentName}</Td>
                <Td>
                  <div>{row.listingTitle ?? row.propertyName ?? '—'}</div>
                  <div className="text-xs capitalize text-slate-500">
                    {row.sourceType.replace(/_/g, ' ')}
                  </div>
                </Td>
                <Td>{formatAgentMoney(row.baseAmount)}</Td>
                <Td>
                  {formatCommissionTerms(row.calcMethod, row.calcValue)}
                </Td>
                <Td className="font-medium text-brand-700">
                  {formatAgentMoney(row.commissionAmount)}
                </Td>
                <Td>
                  <AgentStatusBadge status={row.status} />
                </Td>
                <Td className="text-right">
                  <div className="flex justify-end gap-2">
                    {row.status === 'accrued' ? (
                      <Button
                        size="sm"
                        onClick={() => approve.mutate(row.id)}
                        disabled={approve.isPending}
                      >
                        Approve
                      </Button>
                    ) : null}
                    {row.status === 'accrued' || row.status === 'approved' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => voidCommission.mutate(row.id)}
                        disabled={voidCommission.isPending}
                      >
                        Void
                      </Button>
                    ) : null}
                  </div>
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
    </>
  );
}
