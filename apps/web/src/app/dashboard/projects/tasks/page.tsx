'use client';

import { useProjectOptions, useProjectTasks } from '@saas/hooks';
import { PROJECT_PRIORITIES, PROJECT_TASK_STATUSES } from '@saas/constants';
import {
  Button,
  Card,
  CardBody,
  EmptyRow,
  Input,
  Label,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatDisplayDate,
} from '@saas/ui';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ProjectDateRangeFilter } from '../../../../components/projects/project-date-range-filter';
import {
  ProjectPriorityBadge,
  ProjectTaskStatusBadge,
} from '../../../../components/projects/project-shared';
import { ProjectsAddonGate } from '../../../../components/projects/projects-addon-gate';
import {
  getCurrentYearRange,
  type ProjectYearPreset,
} from '../../../../lib/project-date-utils';

const defaultYearRange = getCurrentYearRange();
const limit = 20;

const selectClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900';

function ProjectTasksPage() {
  const searchParams = useSearchParams();
  const mineFromUrl = searchParams.get('mine') === '1';
  const [page, setPage] = useState(1);
  const [mine, setMine] = useState(mineFromUrl);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [dateFrom, setDateFrom] = useState(defaultYearRange.dateFrom);
  const [dateTo, setDateTo] = useState(defaultYearRange.dateTo);
  const [yearPreset, setYearPreset] =
    useState<ProjectYearPreset>('current-year');

  const { data, isLoading } = useProjectTasks(
    {
      page,
      limit,
      search: search || undefined,
      projectId: projectId || undefined,
      status: status || undefined,
      priority: priority || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      mine,
    },
    true,
  );
  const { data: projects } = useProjectOptions(true);

  const projectOptions = useMemo(
    () => [
      { value: '', label: 'All projects' },
      ...(projects ?? []).map((project) => ({
        value: project.id,
        label: project.name,
        description: project.code ?? undefined,
      })),
    ],
    [projects],
  );

  function applyFilters(event: React.FormEvent) {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  }

  function resetFilters() {
    setSearchInput('');
    setSearch('');
    setProjectId('');
    setStatus('');
    setPriority('');
    setDateFrom(defaultYearRange.dateFrom);
    setDateTo(defaultYearRange.dateTo);
    setYearPreset('current-year');
    setMine(mineFromUrl);
    setPage(1);
  }

  return (
    <ProjectsAddonGate
      title={mine ? 'My Tasks' : 'All Tasks'}
      description="Track and manage project tasks across your portfolio"
    >
      <Card className="mb-6">
        <CardBody>
          <form onSubmit={applyFilters} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <div className="relative xl:col-span-2">
                <Label htmlFor="task-search" className="mb-1.5">
                  Search
                </Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="task-search"
                    placeholder="Search tasks…"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div>
                <Label className="mb-1.5">Project</Label>
                <SearchableSelect
                  value={projectId}
                  onChange={(value) => {
                    setProjectId(value);
                    setPage(1);
                  }}
                  options={projectOptions}
                  placeholder="All projects"
                  searchPlaceholder="Search projects…"
                />
              </div>

              <div>
                <Label className="mb-1.5">Status</Label>
                <select
                  className={selectClass}
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All statuses</option>
                  {PROJECT_TASK_STATUSES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="mb-1.5">Priority</Label>
                <select
                  className={selectClass}
                  value={priority}
                  onChange={(event) => {
                    setPriority(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All priorities</option>
                  {PROJECT_PRIORITIES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={mine}
                  onChange={(event) => {
                    setMine(event.target.checked);
                    setPage(1);
                  }}
                  className="rounded border-slate-300"
                />
                Only my tasks
              </label>
            </div>

            <ProjectDateRangeFilter
              dateFrom={dateFrom}
              dateTo={dateTo}
              onDateFromChange={(value) => {
                setDateFrom(value);
                setYearPreset('all');
                setPage(1);
              }}
              onDateToChange={(value) => {
                setDateTo(value);
                setYearPreset('all');
                setPage(1);
              }}
              preset={yearPreset}
              onPresetChange={setYearPreset}
            />

            <div className="flex items-center gap-2">
              <Button type="submit">Apply filters</Button>
              <Button type="button" variant="secondary" onClick={resetFilters}>
                Reset
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Task</Th>
                <Th>Project</Th>
                <Th>Status</Th>
                <Th>Priority</Th>
                <Th>Assignees</Th>
                <Th>Due</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading tasks…" />
              ) : data?.data.length ? (
                data.data.map((task, index) => (
                  <tr key={task.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td className="font-medium">{task.title}</Td>
                    <Td>
                      <Link
                        href={`/dashboard/projects/${task.projectId}`}
                        className="text-brand-600 hover:text-brand-700"
                      >
                        {task.projectName}
                      </Link>
                    </Td>
                    <Td>
                      <ProjectTaskStatusBadge status={task.status} />
                    </Td>
                    <Td>
                      <ProjectPriorityBadge priority={task.priority} />
                    </Td>
                    <Td>
                      {task.assigneeNames.length
                        ? task.assigneeNames.join(', ')
                        : '—'}
                    </Td>
                    <Td>
                      {task.dueDate ? formatDisplayDate(task.dueDate) : '—'}
                    </Td>
                  </tr>
                ))
              ) : (
                <EmptyRow colSpan={7} message="No tasks found." />
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      {data?.meta ? (
        <div className="mt-4">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </ProjectsAddonGate>
  );
}

export default function ProjectTasksRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <ProjectTasksPage />
    </Suspense>
  );
}
