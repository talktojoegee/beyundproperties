'use client';

import { useAgentsStats, usePropertyAgents } from '@saas/hooks';
import { AGENT_STATUSES } from '@saas/constants';
import {
  Button,
  Card,
  CardBody,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Eye, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  AgentStatusBadge,
  CommissionTriggerLabel,
  formatCommissionTerms,
} from './agents-shared';
import { AgentsDirectoryStatCards } from './agents-section-stat-cards';

export function AgentsDirectoryPanel() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading } = usePropertyAgents({
    page,
    limit,
    search: search || undefined,
    status: status || undefined,
  });
  const { data: stats, isPending: statsPending } = useAgentsStats();

  function selectStatus(next: string) {
    setStatus(next);
    setPage(1);
  }

  return (
    <div className="space-y-0">
      <AgentsDirectoryStatCards
        stats={stats}
        loading={statsPending && !stats}
        activeFilter={status}
        onFilterChange={selectStatus}
      />
      <Card>
        <CardBody className="border-b border-slate-200/80 dark:border-slate-700/80">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-1 flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1">
                <Input
                  label="Search"
                  placeholder="Name, email, or agent code"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div className="w-44">
                <SearchableSelect
                  label="Status"
                  value={status}
                  onChange={(value) => {
                    setStatus(value);
                    setPage(1);
                  }}
                  options={[
                    { value: '', label: 'All statuses' },
                    ...AGENT_STATUSES.map((item) => ({
                      value: item.value,
                      label: item.label,
                    })),
                  ]}
                />
              </div>
            </div>
            <Link href="/dashboard/agents/field/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add agent
              </Button>
            </Link>
          </div>
        </CardBody>

        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Agent</Th>
                <Th>Contact</Th>
                <Th>Commission</Th>
                <Th>Trigger</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading agents…" />
              ) : !data?.data.length ? (
                <EmptyRow
                  colSpan={7}
                  message="No agents yet. Add your first sales agent."
                />
              ) : (
                data.data.map((agent, index) => (
                  <tr key={agent.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td>
                      <Link
                        href={`/dashboard/agents/field/${agent.id}`}
                        className="font-medium text-slate-900 hover:underline dark:text-slate-100"
                      >
                        {agent.fullName}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {agent.agentCode ?? agent.jobTitle ?? '—'}
                      </div>
                    </Td>
                    <Td>
                      <div>{agent.email ?? '—'}</div>
                      <div className="text-xs text-slate-500">
                        {agent.phone ?? '—'}
                      </div>
                    </Td>
                    <Td>
                      {formatCommissionTerms(
                        agent.commissionCalcMethod,
                        agent.commissionValue,
                      )}
                    </Td>
                    <Td>
                      <CommissionTriggerLabel
                        trigger={agent.commissionTrigger}
                      />
                    </Td>
                    <Td>
                      <AgentStatusBadge status={agent.status} />
                    </Td>
                    <Td className="text-right">
                      <Link href={`/dashboard/agents/field/${agent.id}`}>
                        <Button size="sm" variant="secondary">
                          <Eye className="mr-1 h-4 w-4" />
                          View
                        </Button>
                      </Link>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>

        {data?.meta && data.meta.totalPages > 1 ? (
          <CardBody className="border-t border-slate-200/80 py-3 dark:border-slate-700/80">
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              onPageChange={setPage}
            />
          </CardBody>
        ) : null}
      </Card>
    </div>
  );
}
