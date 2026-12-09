'use client';

import {
  useCreateProjectMilestone,
  useCreateProjectTask,
  useHasAccountingAddon,
  useProject,
  useProjectTasks,
  useUpdateProject,
  useUpdateProjectMilestone,
  useUpdateProjectTask,
  useUpdateProjectTaskStatus,
} from '@saas/hooks';
import type { ProjectDetailDto, ProjectTaskDto } from '@saas/types';
import { ApiError } from '@saas/api-client';
import {
  PROJECT_PRIORITIES,
  PROJECT_STATUSES,
  PROJECT_TASK_STATUSES,
} from '@saas/constants';
import {
  Badge,
  Button,
  Card,
  CardBody,
  ColorStatCard,
  CurrencyDisplay,
  DatePicker,
  Input,
  Label,
  RichTextContent,
  SearchableSelect,
  cn,
  formatDisplayDate,
} from '@saas/ui';
import { Calendar, ListTodo, Milestone, Users } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ProjectPriorityBadge, ProjectStatusBadge } from './project-shared';
import { ProjectTaskCard } from './project-task-card';
import { ProjectFinancePanel } from './project-finance-panel';
import { ProjectTeamPanel } from './project-team-panel';
import { ProjectGanttChart } from './project-gantt';

const selectClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900';

type TabKey =
  | 'overview'
  | 'tasks'
  | 'milestones'
  | 'team'
  | 'gantt'
  | 'financing';

function ProjectTabButton({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all',
        active
          ? 'bg-brand-600 text-white'
          : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100',
      )}
    >
      {label}
      {count != null ? (
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-xs',
            active
              ? 'bg-white/20 text-white'
              : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}

function TaskCreateForm({
  project,
  onCreated,
}: {
  project: ProjectDetailDto;
  onCreated: () => void;
}) {
  const createTask = useCreateProjectTask();
  const [title, setTitle] = useState('');
  const [milestoneId, setMilestoneId] = useState('');
  const [assigneeEmployeeIds, setAssigneeEmployeeIds] = useState<string[]>([]);
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('medium');
  const [error, setError] = useState<string | null>(null);

  const milestoneRequired = project.milestones.length > 0;

  const milestoneOptions = useMemo(
    () =>
      project.milestones.map((milestone) => ({
        value: milestone.id,
        label: milestone.name,
      })),
    [project.milestones],
  );

  const teamMembers = useMemo(
    () =>
      project.members.filter(
        (member): member is typeof member & { employeeId: string } =>
          Boolean(member.employeeId) &&
          (member.status ?? 'active') === 'active',
      ),
    [project.members],
  );

  const filteredTeamMembers = useMemo(() => {
    const query = assigneeSearch.trim().toLowerCase();
    return teamMembers.filter((member) => {
      if (!query) return true;
      return (
        member.employeeName?.toLowerCase().includes(query) ||
        member.jobTitle?.toLowerCase().includes(query) ||
        member.employeeNumber?.toLowerCase().includes(query)
      );
    });
  }, [assigneeSearch, teamMembers]);

  function toggleAssignee(employeeId: string) {
    setAssigneeEmployeeIds((current) =>
      current.includes(employeeId)
        ? current.filter((id) => id !== employeeId)
        : [...current, employeeId],
    );
  }

  async function handleSubmit() {
    if (!title.trim()) return;
    if (startDate && dueDate && dueDate < startDate) {
      setError('Due date cannot be before start date');
      return;
    }
    if (milestoneRequired && !milestoneId) {
      setError('Select a milestone for this task');
      return;
    }
    setError(null);
    try {
      await createTask.mutateAsync({
        projectId: project.id,
        title: title.trim(),
        milestoneId: milestoneId || undefined,
        assigneeEmployeeIds: assigneeEmployeeIds.length
          ? assigneeEmployeeIds
          : undefined,
        startDate: startDate || undefined,
        dueDate: dueDate || undefined,
        priority: priority as 'medium',
      });
      setTitle('');
      setMilestoneId('');
      setAssigneeEmployeeIds([]);
      setAssigneeSearch('');
      setStartDate('');
      setDueDate('');
      setPriority('medium');
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create task');
    }
  }

  return (
    <Card className="border-dashed border-slate-200 dark:border-white/10">
      <CardBody className="space-y-4">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">
            New task
          </h3>
          <p className="text-sm text-slate-500">
            Assign work to one or more team members with schedule dates
            {milestoneRequired ? ' and milestone' : ''}.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="md:col-span-2 xl:col-span-3">
            <Label>Task title</Label>
            <Input
              placeholder="What needs to be done?"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          {milestoneRequired ? (
            <div>
              <Label>Milestone</Label>
              <SearchableSelect
                value={milestoneId}
                onChange={setMilestoneId}
                options={milestoneOptions}
                placeholder="Select milestone"
              />
            </div>
          ) : null}
          <div className="md:col-span-2 xl:col-span-3">
            <Label>Assign to</Label>
            <p className="mb-3 text-sm text-slate-500">
              Select one or more team members for this task.
            </p>
            <Input
              placeholder="Search team members…"
              value={assigneeSearch}
              onChange={(event) => setAssigneeSearch(event.target.value)}
              className="mb-3"
            />
            <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              {filteredTeamMembers.length ? (
                filteredTeamMembers.map((member) => {
                  const checked = assigneeEmployeeIds.includes(
                    member.employeeId,
                  );
                  return (
                    <label
                      key={member.employeeId}
                      className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAssignee(member.employeeId)}
                        className="mt-1"
                      />
                      <span>
                        <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                          {member.employeeName ?? 'Team member'}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {[member.jobTitle, member.employeeNumber]
                            .filter(Boolean)
                            .join(' · ') || 'Employee'}
                        </span>
                      </span>
                    </label>
                  );
                })
              ) : (
                <p className="text-sm text-slate-500">
                  No team members available.
                </p>
              )}
            </div>
            {assigneeEmployeeIds.length ? (
              <p className="mt-2 text-xs text-slate-500">
                {assigneeEmployeeIds.length} assignee
                {assigneeEmployeeIds.length === 1 ? '' : 's'} selected
              </p>
            ) : null}
          </div>
          <div>
            <Label>Priority</Label>
            <select
              className={selectClass}
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            >
              {PROJECT_PRIORITIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Start date</Label>
            <DatePicker
              value={startDate}
              onChange={(value) => {
                setError(null);
                setStartDate(value);
                if (dueDate && value && dueDate < value) setDueDate('');
              }}
              placeholder="Start date"
            />
          </div>
          <div>
            <Label>Due date</Label>
            <DatePicker
              value={dueDate}
              onChange={(value) => {
                setError(null);
                if (startDate && value && value < startDate) {
                  setError('Due date cannot be before start date');
                  return;
                }
                setDueDate(value);
              }}
              min={startDate || undefined}
              placeholder="Due date"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            onClick={() => void handleSubmit()}
            loading={createTask.isPending}
            disabled={!title.trim() || (milestoneRequired && !milestoneId)}
          >
            Add task
          </Button>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        </div>
      </CardBody>
    </Card>
  );
}

function TaskRow({
  task,
  onUpdated,
}: {
  task: ProjectTaskDto;
  onUpdated: () => void;
}) {
  const updateTask = useUpdateProjectTask();
  const updateTaskStatus = useUpdateProjectTaskStatus();
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  async function runAction<T>(key: string, action: () => Promise<T>) {
    setPendingAction(key);
    try {
      await action();
      onUpdated();
    } finally {
      setPendingAction(null);
    }
  }

  async function handleStatusChange(status: string) {
    if (task.canUpdateStatus) {
      await runAction('status', () =>
        updateTaskStatus.mutateAsync({
          id: task.id,
          status: status as never,
        }),
      );
      return;
    }

    await runAction('status', () =>
      updateTask.mutateAsync({
        id: task.id,
        input: { status: status as never },
      }),
    );
  }

  return (
    <ProjectTaskCard
      task={task}
      actions={
        <select
          className={cn(selectClass, 'w-auto min-w-[8rem]')}
          value={task.status}
          disabled={pendingAction === 'status'}
          onChange={(event) => void handleStatusChange(event.target.value)}
        >
          {PROJECT_TASK_STATUSES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      }
    />
  );
}

export function ProjectDetailView({ project }: { project: ProjectDetailDto }) {
  const [tab, setTab] = useState<TabKey>('overview');
  const [milestoneName, setMilestoneName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { hasAccounting } = useHasAccountingAddon();

  const { refetch: refetchProject } = useProject(project.id, true);
  const { data: tasksData, refetch: refetchTasks } = useProjectTasks(
    { page: 1, limit: 100, projectId: project.id },
    tab === 'tasks',
  );
  const tasks = tasksData?.data ?? [];
  const activeMemberCount = useMemo(
    () =>
      project.members.filter(
        (member) => (member.status ?? 'active') === 'active',
      ).length,
    [project.members],
  );
  const openTasks = Math.max(0, project.taskCount - project.completedTaskCount);

  function refreshProjectData() {
    if (tab === 'tasks') {
      void refetchTasks();
    }
    void refetchProject();
  }
  const updateProject = useUpdateProject();
  const createMilestone = useCreateProjectMilestone();
  const updateMilestone = useUpdateProjectMilestone();

  async function handleStatusChange(status: string) {
    setError(null);
    try {
      await updateProject.mutateAsync({
        id: project.id,
        input: { status: status as never },
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to update project',
      );
    }
  }

  async function handleAddMilestone() {
    if (!milestoneName.trim()) return;
    setError(null);
    try {
      await createMilestone.mutateAsync({
        projectId: project.id,
        name: milestoneName.trim(),
      });
      setMilestoneName('');
      void refetchProject();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to add milestone',
      );
    }
  }

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'tasks', label: 'Tasks', count: project.taskCount },
    {
      key: 'milestones',
      label: 'Milestones',
      count: project.milestones.length,
    },
    { key: 'team', label: 'Team', count: activeMemberCount },
    { key: 'gantt', label: 'Gantt' },
    ...(hasAccounting
      ? [{ key: 'financing' as const, label: 'Financing' }]
      : []),
  ];

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
        <div
          className="h-1.5"
          style={{ backgroundColor: project.color ?? '#3b82f6' }}
        />
        <CardBody className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <ProjectStatusBadge status={project.status} />
                <ProjectPriorityBadge priority={project.priority} />
                {project.propertyName ? (
                  <Badge tone="gray">{project.propertyName}</Badge>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-slate-600 dark:text-slate-300">
                {project.managerName ? (
                  <span>
                    Manager: <strong>{project.managerName}</strong>
                  </span>
                ) : null}
                {project.startDate ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    {formatDisplayDate(project.startDate)}
                    {project.dueDate
                      ? ` → ${formatDisplayDate(project.dueDate)}`
                      : ''}
                  </span>
                ) : project.dueDate ? (
                  <span>Due {formatDisplayDate(project.dueDate)}</span>
                ) : null}
              </div>
            </div>
            <div className="min-w-[10rem] text-right">
              <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                {project.progressPercent}%
              </p>
              <p className="text-sm text-slate-500">Milestone-based progress</p>
              {project.status === 'completed' && project.completedByName ? (
                <p className="mt-1 text-xs text-slate-500">
                  Marked complete by {project.completedByName}
                  {project.completedAt
                    ? ` · ${formatDisplayDate(project.completedAt.slice(0, 10))}`
                    : ''}
                </p>
              ) : null}
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-slate-500">
              <span>
                {project.completedTaskCount} of {project.taskCount} tasks
                complete
              </span>
              <span>{openTasks} open</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${project.progressPercent}%`,
                  backgroundColor: project.color ?? '#3b82f6',
                }}
              />
            </div>
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Tasks"
          value={String(project.taskCount)}
          hint={`${project.completedTaskCount} completed`}
          color="blue"
          icon={<ListTodo className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Open tasks"
          value={String(openTasks)}
          hint="Active work items"
          color="amber"
          icon={<ListTodo className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Milestones"
          value={String(project.milestones.length)}
          hint="Delivery checkpoints"
          color="emerald"
          icon={<Milestone className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Team"
          value={String(activeMemberCount)}
          hint="Active members"
          color="violet"
          icon={<Users className="h-5 w-5" />}
        />
      </div>

      <div className="overflow-x-auto rounded-2xl bg-slate-100/80 p-1.5 dark:bg-slate-800/50">
        <div className="flex w-max min-w-full gap-1">
          {tabs.map((item) => (
            <ProjectTabButton
              key={item.key}
              active={tab === item.key}
              label={item.label}
              count={item.count}
              onClick={() => setTab(item.key)}
            />
          ))}
        </div>
      </div>

      {tab === 'overview' ? (
        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardBody className="space-y-4">
              <h3 className="font-semibold">About this project</h3>
              {project.description ? (
                <RichTextContent
                  html={project.description}
                  className="prose prose-sm max-w-none text-slate-600 dark:prose-invert dark:text-slate-400"
                />
              ) : (
                <p className="text-sm text-slate-500">
                  No description provided.
                </p>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardBody className="space-y-4">
              <h3 className="font-semibold">Details</h3>
              <dl className="space-y-3 text-sm">
                {project.estimatedCost != null ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Estimated</dt>
                    <dd className="font-medium">
                      <CurrencyDisplay
                        amount={project.estimatedCost}
                        currency={project.currency}
                      />
                    </dd>
                  </div>
                ) : null}
                {project.actualCost != null ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Actual</dt>
                    <dd className="font-medium">
                      <CurrencyDisplay
                        amount={project.actualCost}
                        currency={project.currency}
                      />
                    </dd>
                  </div>
                ) : null}
                {project.completedAt ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Completed</dt>
                    <dd className="text-right font-medium">
                      {formatDisplayDate(project.completedAt.slice(0, 10))}
                      {project.completedByName ? (
                        <span className="block text-xs font-normal text-slate-500">
                          Marked complete by {project.completedByName}
                        </span>
                      ) : null}
                    </dd>
                  </div>
                ) : null}
              </dl>
              <div>
                <Label>Project status</Label>
                <select
                  className={selectClass}
                  value={project.status}
                  disabled={updateProject.isPending}
                  onChange={(event) =>
                    void handleStatusChange(event.target.value)
                  }
                >
                  {PROJECT_STATUSES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </CardBody>
          </Card>
          <Card className="xl:col-span-3">
            <CardBody>
              <h3 className="mb-4 font-semibold">Recent tasks</h3>
              {project.recentTasks.length ? (
                <div className="space-y-3">
                  {project.recentTasks.map((task) => (
                    <ProjectTaskCard key={task.id} task={task} compact />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No tasks yet.</p>
              )}
            </CardBody>
          </Card>
        </div>
      ) : null}

      {tab === 'tasks' ? (
        <div className="space-y-4">
          <TaskCreateForm project={project} onCreated={refreshProjectData} />
          {tasks.length ? (
            <div className="max-h-[32rem] space-y-3 overflow-y-auto pr-1">
              {tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onUpdated={refreshProjectData}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardBody className="py-10 text-center text-sm text-slate-500">
                No tasks yet. Create one above to start tracking progress.
              </CardBody>
            </Card>
          )}
        </div>
      ) : null}

      {tab === 'milestones' ? (
        <Card>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Input
                placeholder="Milestone name…"
                value={milestoneName}
                onChange={(event) => setMilestoneName(event.target.value)}
                className="max-w-md"
              />
              <Button
                type="button"
                loading={createMilestone.isPending}
                onClick={() => void handleAddMilestone()}
              >
                Add milestone
              </Button>
            </div>
            <div className="space-y-2">
              {project.milestones.length ? (
                project.milestones.map((milestone) => (
                  <div
                    key={milestone.id}
                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/dashboard/projects/milestones/${milestone.id}`}
                          className="font-medium text-brand-600 hover:text-brand-700"
                        >
                          {milestone.name}
                        </Link>
                        <p className="mt-1 text-xs text-slate-500">
                          {milestone.dueDate
                            ? formatDisplayDate(milestone.dueDate)
                            : 'No due date'}{' '}
                          · {milestone.completedTaskCount ?? 0} of{' '}
                          {milestone.taskCount ?? 0} tasks done
                        </p>
                        <div className="mt-3 space-y-1">
                          <div className="flex justify-between text-xs text-slate-500">
                            <span>Progress</span>
                            <span>{milestone.progressPercent}%</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{ width: `${milestone.progressPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                        <Link
                          href={`/dashboard/projects/milestones/${milestone.id}`}
                          className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          View tasks
                        </Link>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          loading={updateMilestone.isPending}
                          onClick={() =>
                            void updateMilestone.mutateAsync({
                              id: milestone.id,
                              input: {
                                status:
                                  milestone.status === 'completed'
                                    ? 'pending'
                                    : 'completed',
                              },
                            })
                          }
                        >
                          {milestone.status === 'completed'
                            ? 'Reopen'
                            : 'Complete'}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No milestones yet.</p>
              )}
            </div>
          </CardBody>
        </Card>
      ) : null}

      {tab === 'team' ? (
        <ProjectTeamPanel project={project} onChanged={refreshProjectData} />
      ) : null}

      {tab === 'gantt' ? <ProjectGanttChart projectId={project.id} /> : null}

      {tab === 'financing' && hasAccounting ? (
        <ProjectFinancePanel project={project} />
      ) : null}

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
    </div>
  );
}
