'use client';

import {
  useCreatePropertyAgent,
  useCreatePropertyAgentAssignment,
  usePropertyAgentAssignments,
  usePropertyAgentsAll,
  useUpdatePropertyAgentAssignment,
} from '@saas/hooks';
import { AGENT_ASSIGNMENT_ROLES } from '@saas/constants';
import { ApiError } from '@saas/api-client';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  EmptyRow,
  Input,
  SearchableSelect,
  Table,
  Td,
  Th,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import {
  propertyAgentFormSchema,
  propertyAgentFormToCreateInput,
  type PropertyAgentFormInput,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Briefcase, Plus, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AgentStatusBadge, AssignmentRoleLabel } from '../agents/agents-shared';

function formatAgentActionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.message === 'Insufficient permissions') {
      return 'You need Agents access to register or assign field agents. Open Marketplace → activate the Agents addon, then sign out and back in. Workspace owners should have access automatically after a refresh.';
    }
    return error.message;
  }
  return 'Could not complete this agent action.';
}

function SectionTitle({ title }: { title: string }) {
  return (
    <span className="flex items-center gap-2">
      <Briefcase className="h-4 w-4 text-brand-600" />
      {title}
    </span>
  );
}

export function PropertyDetailSaleAgentsPanel({
  propertyId,
}: {
  propertyId: string;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [agentId, setAgentId] = useState('');
  const [role, setRole] = useState('selling_agent');
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading } = usePropertyAgentAssignments({
    propertyId,
    page: 1,
    limit: 50,
  });
  const { data: agents } = usePropertyAgentsAll();
  const createAgent = useCreatePropertyAgent();
  const createAssignment = useCreatePropertyAgentAssignment();
  const updateAssignment = useUpdatePropertyAgentAssignment();

  const assignments = data?.data ?? [];
  const assignedAgentIds = useMemo(
    () =>
      new Set(
        assignments
          .filter((row) => row.status === 'active')
          .map((row) => row.agentId),
      ),
    [assignments],
  );
  const availableAgents = (agents ?? []).filter(
    (agent) => agent.status === 'active' && !assignedAgentIds.has(agent.id),
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PropertyAgentFormInput>({
    resolver: zodResolver(propertyAgentFormSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      commissionRate: 5,
      specialization: '',
      licenseNumber: '',
      agentType: 'independent',
      employeeId: undefined,
      status: 'active',
    },
  });

  function openDialog(nextMode: 'existing' | 'new') {
    setMode(nextMode);
    setAgentId('');
    setRole('selling_agent');
    setFormError(null);
    reset({
      fullName: '',
      email: '',
      phone: '',
      commissionRate: 5,
      specialization: '',
      licenseNumber: '',
      agentType: 'independent',
      employeeId: undefined,
      status: 'active',
    });
    setDialogOpen(true);
  }

  async function handleAssignExisting() {
    setFormError(null);
    if (!agentId) {
      setFormError('Select an agent to assign.');
      return;
    }

    try {
      await createAssignment.mutateAsync({
        agentId,
        propertyId,
        role: role as 'listing_agent' | 'selling_agent' | 'referral',
      });
      notifyTransactionSuccess('Agent assigned to this property');
      setDialogOpen(false);
    } catch (error) {
      notifyTransactionError(
        'Could not assign agent',
        error instanceof ApiError ? error.message : undefined,
      );
      setFormError(formatAgentActionError(error));
    }
  }

  async function handleRegisterAndAssign(values: PropertyAgentFormInput) {
    setFormError(null);
    try {
      const agent = await createAgent.mutateAsync(
        propertyAgentFormToCreateInput(values),
      );
      await createAssignment.mutateAsync({
        agentId: agent.id,
        propertyId,
        role: role as 'listing_agent' | 'selling_agent' | 'referral',
      });
      notifyTransactionSuccess('Agent registered and assigned');
      setDialogOpen(false);
    } catch (error) {
      notifyTransactionError(
        'Could not register agent',
        error instanceof ApiError ? error.message : undefined,
      );
      setFormError(formatAgentActionError(error));
    }
  }

  const busy = createAgent.isPending || createAssignment.isPending;

  return (
    <>
      <Card>
        <CardHeader
          title={
            <SectionTitle
              title={`Sale Agents${assignments.length > 0 ? ` (${assignments.length})` : ''}`}
            />
          }
          action={
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => openDialog('new')}
              >
                <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                Register
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => openDialog('existing')}
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Assign
              </Button>
            </div>
          }
        />
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <Th>Agent</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th className="text-right"> </Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={4} message="Loading agents…" />
              ) : assignments.length === 0 ? (
                <EmptyRow
                  colSpan={4}
                  message="No agents assigned to this property yet."
                />
              ) : (
                assignments.map((row) => (
                  <tr key={row.id}>
                    <Td>
                      <Link
                        href={`/dashboard/agents/field/${row.agentId}`}
                        className="font-medium text-slate-900 hover:text-brand-600 dark:text-slate-100"
                      >
                        {row.agentName}
                      </Link>
                    </Td>
                    <Td>
                      <AssignmentRoleLabel role={row.role} />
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
      </Card>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={mode === 'new' ? 'Register and assign agent' : 'Assign agent'}
        description={
          mode === 'new'
            ? 'Create an agent record and assign them to this property.'
            : 'Choose an existing agent and their role on this property.'
        }
        size="md"
      >
        <div className="mb-4 flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={mode === 'existing' ? 'primary' : 'secondary'}
            onClick={() => setMode('existing')}
          >
            Existing agent
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === 'new' ? 'primary' : 'secondary'}
            onClick={() => setMode('new')}
          >
            New agent
          </Button>
        </div>

        {mode === 'existing' ? (
          <div className="space-y-4">
            <SearchableSelect
              label="Agent"
              value={agentId}
              onChange={setAgentId}
              searchPlaceholder="Search agents"
              emptyMessage="No unassigned agents. Register a new agent instead."
              options={availableAgents.map((agent) => ({
                value: agent.id,
                label: agent.fullName,
                description: agent.email ?? agent.phone ?? undefined,
              }))}
            />
            {availableAgents.length === 0 ? (
              <p className="text-sm text-slate-500">
                {(agents ?? []).length === 0
                  ? 'No agents in the directory yet.'
                  : 'All active agents are already assigned here.'}{' '}
                <button
                  type="button"
                  className="font-medium text-brand-600 hover:underline"
                  onClick={() => setMode('new')}
                >
                  Register a new agent
                </button>
                .
              </p>
            ) : null}
            <SearchableSelect
              label="Role"
              value={role}
              onChange={setRole}
              options={AGENT_ASSIGNMENT_ROLES.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
            />
            {formError ? (
              <p className="text-sm text-rose-600">{formError}</p>
            ) : null}
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void handleAssignExisting()}
                disabled={!agentId}
                loading={busy}
              >
                Assign agent
              </Button>
            </div>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={handleSubmit(
              (values) => void handleRegisterAndAssign(values),
            )}
          >
            <Input
              label="Full name"
              placeholder="Adaeze Okonkwo"
              error={errors.fullName?.message}
              required
              {...register('fullName')}
            />
            <Input
              label="Email"
              type="email"
              placeholder="agent@example.com"
              error={errors.email?.message}
              required
              {...register('email')}
            />
            <Input
              label="Phone"
              placeholder="08012345678"
              error={errors.phone?.message}
              required
              {...register('phone')}
            />
            <Input
              label="Commission rate (%)"
              type="number"
              min={0}
              max={100}
              step="0.01"
              error={errors.commissionRate?.message}
              required
              {...register('commissionRate', { valueAsNumber: true })}
            />
            <SearchableSelect
              label="Role on this property"
              value={role}
              onChange={setRole}
              options={AGENT_ASSIGNMENT_ROLES.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
            />
            {formError ? (
              <p className="text-sm text-rose-600">{formError}</p>
            ) : null}
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={busy}>
                Register and assign
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
