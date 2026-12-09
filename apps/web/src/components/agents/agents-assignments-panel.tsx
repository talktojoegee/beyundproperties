'use client';

import {
  useAgentsStats,
  useCreatePropertyAgentAssignment,
  usePropertyAgentAssignments,
  usePropertyAgentsAll,
  usePropertyListings,
  useProperties,
  useUpdatePropertyAgentAssignment,
} from '@saas/hooks';
import {
  AGENT_ASSIGNMENT_ROLES,
  AGENT_ASSIGNMENT_STATUSES,
  AGENT_COMMISSION_CALC_METHODS,
  AGENT_COMMISSION_TRIGGERS,
} from '@saas/constants';
import {
  Button,
  Card,
  CardBody,
  Dialog,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Textarea,
  Th,
} from '@saas/ui';
import { Plus } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import {
  AgentStatusBadge,
  AssignmentRoleLabel,
  CommissionTriggerLabel,
  formatCommissionTerms,
} from './agents-shared';
import { AgentsAssignmentsStatCards } from './agents-section-stat-cards';

function FormField({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required ? <span className="text-rose-500"> *</span> : null}
      </label>
      {children}
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function AgentsAssignmentsPanel() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    agentId: '',
    listingId: '',
    propertyId: '',
    role: 'selling_agent',
    commissionCalcMethod: '',
    commissionValue: '',
    commissionTrigger: '',
    notes: '',
  });
  const limit = 20;

  const { data, isLoading } = usePropertyAgentAssignments({
    page,
    limit,
    status: status || undefined,
  });
  const { data: agents } = usePropertyAgentsAll();
  const { data: listings } = usePropertyListings({ page: 1, limit: 100 });
  const { data: properties } = useProperties({ page: 1, limit: 100 });
  const createAssignment = useCreatePropertyAgentAssignment();
  const updateAssignment = useUpdatePropertyAgentAssignment();
  const { data: stats, isPending: statsPending } = useAgentsStats();

  function selectStatus(next: string) {
    setStatus(next);
    setPage(1);
  }

  async function handleCreate() {
    await createAssignment.mutateAsync({
      agentId: form.agentId,
      listingId: form.listingId || undefined,
      propertyId: form.propertyId || undefined,
      role: form.role as 'listing_agent' | 'selling_agent' | 'referral',
      commissionCalcMethod: form.commissionCalcMethod
        ? (form.commissionCalcMethod as 'flat' | 'rate')
        : undefined,
      commissionValue: form.commissionValue
        ? Number(form.commissionValue)
        : undefined,
      commissionTrigger: form.commissionTrigger
        ? (form.commissionTrigger as 'payment_received' | 'sale_closed')
        : undefined,
      notes: form.notes || undefined,
    });
    setDialogOpen(false);
    setForm({
      agentId: '',
      listingId: '',
      propertyId: '',
      role: 'selling_agent',
      commissionCalcMethod: '',
      commissionValue: '',
      commissionTrigger: '',
      notes: '',
    });
  }

  return (
    <>
      <AgentsAssignmentsStatCards
        stats={stats}
        loading={statsPending && !stats}
        activeFilter={status}
        onFilterChange={selectStatus}
      />
      <Card>
        <CardBody className="border-b border-slate-200/80 dark:border-slate-700/80">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-44">
              <FormField label="Status">
                <SearchableSelect
                  value={status}
                  placeholder="All statuses"
                  onChange={(value) => {
                    setStatus(value);
                    setPage(1);
                  }}
                  options={[
                    { value: '', label: 'All statuses' },
                    ...AGENT_ASSIGNMENT_STATUSES.map((item) => ({
                      value: item.value,
                      label: item.label,
                    })),
                  ]}
                />
              </FormField>
            </div>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New assignment
            </Button>
          </div>
        </CardBody>

        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Agent</Th>
                <Th>Listing / property</Th>
                <Th>Role</Th>
                <Th>Commission override</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading assignments…" />
              ) : !data?.data.length ? (
                <EmptyRow colSpan={7} message="No assignments yet." />
              ) : (
                data.data.map((row, index) => (
                  <tr key={row.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td>{row.agentName}</Td>
                    <Td>
                      <div>{row.listingTitle ?? row.propertyName ?? '—'}</div>
                      {row.listingTitle && row.propertyName ? (
                        <div className="text-xs text-slate-500">
                          {row.propertyName}
                        </div>
                      ) : null}
                    </Td>
                    <Td>
                      <AssignmentRoleLabel role={row.role} />
                    </Td>
                    <Td>
                      {row.commissionCalcMethod ? (
                        <>
                          {formatCommissionTerms(
                            row.commissionCalcMethod,
                            row.commissionValue ?? '0',
                          )}
                          {row.commissionTrigger ? (
                            <div className="text-xs text-slate-500">
                              <CommissionTriggerLabel
                                trigger={row.commissionTrigger}
                              />
                            </div>
                          ) : null}
                        </>
                      ) : (
                        <span className="text-slate-500">Agent default</span>
                      )}
                    </Td>
                    <Td>
                      <AgentStatusBadge status={row.status} />
                    </Td>
                    <Td className="text-right">
                      {row.status === 'active' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            updateAssignment.mutate({
                              id: row.id,
                              input: { status: 'completed' },
                            })
                          }
                          disabled={updateAssignment.isPending}
                        >
                          Complete
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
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

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Assign agent"
        size="lg"
      >
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Assignment details
            </h4>
            <p className="mt-0.5 text-xs text-slate-500">
              Choose the agent, role, and the listing or property for this
              assignment.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField label="Agent" required>
                <SearchableSelect
                  value={form.agentId}
                  placeholder="Select agent"
                  onChange={(value) =>
                    setForm((prev) => ({ ...prev, agentId: value }))
                  }
                  options={(agents ?? []).map((agent) => ({
                    value: agent.id,
                    label: agent.fullName,
                  }))}
                />
              </FormField>
              <FormField label="Role" required>
                <SearchableSelect
                  value={form.role}
                  placeholder="Select role"
                  onChange={(value) =>
                    setForm((prev) => ({ ...prev, role: value }))
                  }
                  options={AGENT_ASSIGNMENT_ROLES.map((item) => ({
                    value: item.value,
                    label: item.label,
                  }))}
                />
              </FormField>
              <FormField
                label="Listing"
                hint="Optional if a property is selected below."
              >
                <SearchableSelect
                  value={form.listingId}
                  placeholder="Select listing"
                  onChange={(value) =>
                    setForm((prev) => ({ ...prev, listingId: value }))
                  }
                  options={[
                    { value: '', label: 'None' },
                    ...(listings?.data ?? []).map((listing) => ({
                      value: listing.id,
                      label: listing.title,
                    })),
                  ]}
                />
              </FormField>
              <FormField
                label="Property"
                hint="Required if no listing is selected."
              >
                <SearchableSelect
                  value={form.propertyId}
                  placeholder="Select property"
                  onChange={(value) =>
                    setForm((prev) => ({ ...prev, propertyId: value }))
                  }
                  options={[
                    { value: '', label: 'None' },
                    ...(properties?.data ?? []).map((property) => ({
                      value: property.id,
                      label: property.name,
                    })),
                  ]}
                />
              </FormField>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Commission override
            </h4>
            <p className="mt-0.5 text-xs text-slate-500">
              Leave blank to use the agent&apos;s default commission terms.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField label="Calculation method">
                <SearchableSelect
                  value={form.commissionCalcMethod}
                  placeholder="Use agent default"
                  onChange={(value) =>
                    setForm((prev) => ({
                      ...prev,
                      commissionCalcMethod: value,
                    }))
                  }
                  options={[
                    { value: '', label: 'Use agent default' },
                    ...AGENT_COMMISSION_CALC_METHODS.map((item) => ({
                      value: item.value,
                      label: item.label,
                    })),
                  ]}
                />
              </FormField>
              <FormField
                label="Commission value"
                hint={
                  form.commissionCalcMethod === 'rate'
                    ? 'Percentage, e.g. 2.5'
                    : form.commissionCalcMethod === 'flat'
                      ? 'Fixed amount in your currency'
                      : 'Set calculation method first'
                }
              >
                <Input
                  type="number"
                  min={0}
                  placeholder={
                    form.commissionCalcMethod === 'rate'
                      ? 'e.g. 2.5'
                      : 'e.g. 50000'
                  }
                  value={form.commissionValue}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      commissionValue: event.target.value,
                    }))
                  }
                />
              </FormField>
              <FormField label="Commission trigger">
                <SearchableSelect
                  value={form.commissionTrigger}
                  placeholder="Use agent default"
                  onChange={(value) =>
                    setForm((prev) => ({ ...prev, commissionTrigger: value }))
                  }
                  options={[
                    { value: '', label: 'Use agent default' },
                    ...AGENT_COMMISSION_TRIGGERS.map((item) => ({
                      value: item.value,
                      label: item.label,
                    })),
                  ]}
                />
              </FormField>
            </div>
          </div>

          <FormField label="Notes">
            <Textarea
              rows={3}
              placeholder="Internal notes about this assignment (optional)"
              value={form.notes}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, notes: event.target.value }))
              }
            />
          </FormField>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={
              !form.agentId ||
              (!form.listingId && !form.propertyId) ||
              createAssignment.isPending
            }
          >
            Create assignment
          </Button>
        </div>
      </Dialog>
    </>
  );
}
