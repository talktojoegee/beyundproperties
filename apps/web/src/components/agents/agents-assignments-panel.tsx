'use client';

import {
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
  EmptyRow,
  Input,
  Dialog,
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
import { useState } from 'react';
import {
  AgentStatusBadge,
  AssignmentRoleLabel,
  CommissionMethodLabel,
  CommissionTriggerLabel,
  formatCommissionTerms,
} from './agents-shared';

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
              ...AGENT_ASSIGNMENT_STATUSES.map((item) => ({
                value: item.value,
                label: item.label,
              })),
            ]}
          />
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New assignment
        </Button>
      </div>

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
                <SerialTd index={index} page={page} limit={limit} />
                <Td>{row.agentName}</Td>
                <Td>
                  <div>{row.listingTitle ?? row.propertyName ?? '—'}</div>
                  <div className="text-xs text-slate-500">
                    {row.listingTitle && row.propertyName
                      ? row.propertyName
                      : null}
                  </div>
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
                    >
                      Complete
                    </Button>
                  ) : null}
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
        title="Assign agent"
        size="lg"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <SearchableSelect
            label="Agent"
            value={form.agentId}
            onChange={(value) => setForm((prev) => ({ ...prev, agentId: value }))}
            options={(agents ?? []).map((agent) => ({
              value: agent.id,
              label: agent.fullName,
            }))}
          />
          <SearchableSelect
            label="Role"
            value={form.role}
            onChange={(value) => setForm((prev) => ({ ...prev, role: value }))}
            options={AGENT_ASSIGNMENT_ROLES.map((item) => ({
              value: item.value,
              label: item.label,
            }))}
          />
          <SearchableSelect
            label="Listing"
            value={form.listingId}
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
          <SearchableSelect
            label="Property"
            value={form.propertyId}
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
          <SearchableSelect
            label="Override method (optional)"
            value={form.commissionCalcMethod}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, commissionCalcMethod: value }))
            }
            options={[
              { value: '', label: 'Use agent default' },
              ...AGENT_COMMISSION_CALC_METHODS.map((item) => ({
                value: item.value,
                label: item.label,
              })),
            ]}
          />
          <Input
            label="Override value (optional)"
            type="number"
            min={0}
            value={form.commissionValue}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                commissionValue: event.target.value,
              }))
            }
          />
          <SearchableSelect
            label="Override trigger (optional)"
            value={form.commissionTrigger}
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
          <div className="sm:col-span-2">
            <Textarea
              label="Notes"
              rows={2}
              value={form.notes}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, notes: event.target.value }))
              }
            />
          </div>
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
