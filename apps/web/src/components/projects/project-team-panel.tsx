'use client';

import {
  useAddProjectMember,
  useProjectEmployeeOptions,
  useUpdateProjectMember,
} from '@saas/hooks';
import type { ProjectDetailDto, ProjectMemberDto } from '@saas/types';
import {
  getProjectMemberRoleLabel,
  getProjectMemberStatusLabel,
  PROJECT_MEMBER_ROLES,
} from '@saas/constants';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  Dialog,
  Label,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  cn,
  formatDisplayDate,
} from '@saas/ui';
import { UserMinus, UserPlus, UserRoundCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { resolveApiAssetUrl } from '../../lib/property-utils';

function ProjectMemberAvatar({ member }: { member: ProjectMemberDto }) {
  const name = member.employeeName ?? 'Team member';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (member.employeePhotoUrl) {
    return (
      <img
        src={resolveApiAssetUrl(member.employeePhotoUrl)}
        alt={name}
        className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
      />
    );
  }

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
      {initials || '?'}
    </div>
  );
}

function isActiveMember(member: ProjectMemberDto) {
  return (member.status ?? 'active') === 'active';
}

export function ProjectTeamPanel({
  project,
  onChanged,
}: {
  project: ProjectDetailDto;
  onChanged: () => void;
}) {
  const addMember = useAddProjectMember();
  const updateMember = useUpdateProjectMember();
  const [addOpen, setAddOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [role, setRole] = useState('member');
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [disengageTarget, setDisengageTarget] =
    useState<ProjectMemberDto | null>(null);

  const { data: employees = [], isFetching: loadingEmployees } =
    useProjectEmployeeOptions(addOpen);

  const activeIds = useMemo(
    () =>
      new Set(
        project.members
          .filter(isActiveMember)
          .map((member) => member.employeeId)
          .filter(Boolean),
      ),
    [project.members],
  );

  const employeeOptions = useMemo(
    () =>
      employees
        .filter((employee) => !activeIds.has(employee.id))
        .map((employee) => ({
          value: employee.id,
          label: employee.label,
          description:
            [employee.jobTitle, employee.employeeNumber]
              .filter(Boolean)
              .join(' · ') || undefined,
        })),
    [activeIds, employees],
  );

  async function handleAdd() {
    if (!employeeId) return;
    setError(null);
    try {
      await addMember.mutateAsync({
        projectId: project.id,
        employeeId,
        role: role as (typeof PROJECT_MEMBER_ROLES)[number]['value'],
      });
      setEmployeeId('');
      setRole('member');
      setAddOpen(false);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add team member');
    }
  }

  async function handleStatusChange(
    member: ProjectMemberDto,
    status: 'active' | 'disengaged',
  ) {
    setError(null);
    setPendingId(member.id);
    try {
      await updateMember.mutateAsync({ id: member.id, input: { status } });
      setDisengageTarget(null);
      onChanged();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : status === 'disengaged'
            ? 'Failed to disengage team member'
            : 'Failed to re-engage team member',
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Project team
            </h3>
            <p className="text-sm text-slate-500">
              Add people from HR, or disengage members without deleting history.
            </p>
          </div>
          <Button type="button" onClick={() => setAddOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Add team member
          </Button>
        </div>

        {project.members.length ? (
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Member</Th>
                <Th>Employee ID</Th>
                <Th>Job title</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {project.members.map((member, index) => {
                const active = isActiveMember(member);
                const isManager =
                  Boolean(project.managerEmployeeId) &&
                  member.employeeId === project.managerEmployeeId;
                return (
                  <tr
                    key={member.id}
                    className={cn(!active && 'bg-slate-50/80 dark:bg-slate-900/40')}
                  >
                    <SerialTd
                      index={index}
                      page={1}
                      pageSize={project.members.length}
                    />
                    <Td>
                      <div
                        className={cn(
                          'flex items-center gap-3',
                          !active && 'opacity-70',
                        )}
                      >
                        <ProjectMemberAvatar member={member} />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {member.employeeName ?? 'Member'}
                          </p>
                          {!active && member.disengagedAt ? (
                            <p className="text-xs text-slate-500">
                              Disengaged {formatDisplayDate(member.disengagedAt)}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </Td>
                    <Td className="text-slate-600 dark:text-slate-300">
                      {member.employeeNumber ?? '—'}
                    </Td>
                    <Td className="text-slate-600 dark:text-slate-300">
                      {member.jobTitle ?? '—'}
                    </Td>
                    <Td>
                      <Badge tone="brand">
                        {getProjectMemberRoleLabel(member.role) ?? member.role}
                      </Badge>
                    </Td>
                    <Td>
                      <Badge tone={active ? 'green' : 'gray'}>
                        {getProjectMemberStatusLabel(member.status) ??
                          (active ? 'Active' : 'Disengaged')}
                      </Badge>
                    </Td>
                    <Td className="text-right">
                      {active ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          loading={pendingId === member.id}
                          disabled={isManager}
                          title={
                            isManager
                              ? 'Assign a new project manager before disengaging this person'
                              : 'Disengage from this project'
                          }
                          onClick={() => setDisengageTarget(member)}
                        >
                          <UserMinus className="h-4 w-4" />
                          Disengage
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          loading={pendingId === member.id}
                          onClick={() =>
                            void handleStatusChange(member, 'active')
                          }
                        >
                          <UserRoundCheck className="h-4 w-4" />
                          Re-engage
                        </Button>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-700">
            No team members assigned yet.
          </p>
        )}

        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      </CardBody>

      <Dialog
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setError(null);
          setEmployeeId('');
          setRole('member');
        }}
        title="Add team member"
        description="Choose an employee to join this project. Disengaged people can be added again to restore their membership."
        size="md"
      >
        <div className="space-y-4">
          <div>
            <Label>Employee</Label>
            <SearchableSelect
              value={employeeId}
              onChange={setEmployeeId}
              options={employeeOptions}
              placeholder={
                loadingEmployees ? 'Loading people…' : 'Search employees'
              }
              emptyMessage="No available employees"
            />
          </div>
          <div>
            <Label>Project role</Label>
            <select
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
              value={role}
              onChange={(event) => setRole(event.target.value)}
            >
              {PROJECT_MEMBER_ROLES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              loading={addMember.isPending}
              disabled={!employeeId}
              onClick={() => void handleAdd()}
            >
              Add to team
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(disengageTarget)}
        onClose={() => setDisengageTarget(null)}
        title="Disengage team member"
        description="They will leave this project’s active team and can no longer be assigned new tasks. History and past assignments stay in place."
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Disengage{' '}
            <strong>{disengageTarget?.employeeName ?? 'this person'}</strong>{' '}
            from {project.name}?
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDisengageTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={Boolean(
                disengageTarget && pendingId === disengageTarget.id,
              )}
              onClick={() =>
                disengageTarget
                  ? void handleStatusChange(disengageTarget, 'disengaged')
                  : undefined
              }
            >
              Disengage
            </Button>
          </div>
        </div>
      </Dialog>
    </Card>
  );
}
