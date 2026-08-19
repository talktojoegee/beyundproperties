'use client';

import { useProjects } from '@saas/hooks';
import { PROJECT_PRIORITIES, PROJECT_STATUSES } from '@saas/constants';
import {
  Button,
  Card,
  CardBody,
  EmptyRow,
  Input,
  Label,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  cn,
  formatDisplayDate,
} from '@saas/ui';
import { FolderKanban, Search, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ProjectDateRangeFilter } from '../../../../components/projects/project-date-range-filter';
import {
  ProjectPriorityBadge,
  ProjectStatusBadge,
} from '../../../../components/projects/project-shared';
import { ProjectsAddonGate } from '../../../../components/projects/projects-addon-gate';
import {
  getCurrentYearRange,
  type ProjectYearPreset,
} from '../../../../lib/project-date-utils';

type ProjectsTab = 'all' | 'mine';

const selectClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900';

const defaultYearRange = getCurrentYearRange();
const limit = 20;

function ProjectsTabButton({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: typeof FolderKanban;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all',
        active
          ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm shadow-brand-600/25'
          : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100',
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

export default function ProjectsListPage() {
  const [activeTab, setActiveTab] = useState<ProjectsTab>('all');
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [dateFrom, setDateFrom] = useState(defaultYearRange.dateFrom);
  const [dateTo, setDateTo] = useState(defaultYearRange.dateTo);
  const [yearPreset, setYearPreset] = useState<ProjectYearPreset>('current-year');

  const { data, isLoading } = useProjects(
    {
      page,
      limit,
      search: search || undefined,
      status: status || undefined,
      priority: priority || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      mine: activeTab === 'mine',
    },
    true,
  );

  function applyFilters(event: React.FormEvent) {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  }

  function resetFilters() {
    setSearchInput('');
    setSearch('');
    setStatus('');
    setPriority('');
    setDateFrom(defaultYearRange.dateFrom);
    setDateTo(defaultYearRange.dateTo);
    setYearPreset('current-year');
    setPage(1);
  }

  const projects = data?.data ?? [];

  return (
    <ProjectsAddonGate
      title="All Projects"
      description="Manage your project portfolio"
      action={
        <Link href="/dashboard/projects/new">
          <Button>New Project</Button>
        </Link>
      }
    >
      <div className="mb-6 overflow-x-auto rounded-2xl bg-slate-100/80 p-1.5 dark:bg-slate-800/50">
        <div className="flex w-max min-w-full gap-1">
          <ProjectsTabButton
            active={activeTab === 'all'}
            label="All projects"
            icon={FolderKanban}
            onClick={() => {
              setActiveTab('all');
              setPage(1);
            }}
          />
          <ProjectsTabButton
            active={activeTab === 'mine'}
            label="My projects"
            icon={UserRound}
            onClick={() => {
              setActiveTab('mine');
              setPage(1);
            }}
          />
        </div>
      </div>

      <Card className="mb-6">
        <CardBody>
          <form onSubmit={applyFilters} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="relative xl:col-span-2">
                <Label htmlFor="project-search" className="mb-1.5">
                  Search
                </Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="project-search"
                    placeholder="Search by name or code…"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    className="pl-9"
                  />
                </div>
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
                  {PROJECT_STATUSES.map((item) => (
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
                <Th>Project</Th>
                <Th>Property</Th>
                <Th>Status</Th>
                <Th>Priority</Th>
                <Th>Progress</Th>
                <Th>Tasks</Th>
                <Th>Due</Th>
                <Th>Manager</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={9} message="Loading projects…" />
              ) : projects.length ? (
                projects.map((project, index) => (
                  <tr key={project.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td>
                      <Link
                        href={`/dashboard/projects/${project.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {project.name}
                      </Link>
                      {project.code ? (
                        <p className="text-xs text-slate-500">{project.code}</p>
                      ) : null}
                    </Td>
                    <Td>{project.propertyName ?? '—'}</Td>
                    <Td>
                      <ProjectStatusBadge status={project.status} />
                    </Td>
                    <Td>
                      <ProjectPriorityBadge priority={project.priority} />
                    </Td>
                    <Td>{project.progressPercent}%</Td>
                    <Td>
                      {project.completedTaskCount}/{project.taskCount}
                    </Td>
                    <Td>
                      {project.dueDate
                        ? formatDisplayDate(project.dueDate)
                        : '—'}
                    </Td>
                    <Td>{project.managerName ?? '—'}</Td>
                  </tr>
                ))
              ) : (
                <EmptyRow
                  colSpan={9}
                  message={
                    activeTab === 'mine'
                      ? 'No projects on your team'
                      : 'No projects found'
                  }
                />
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

      {!isLoading && !projects.length ? (
        <div className="mt-4 text-center">
          {activeTab === 'all' ? (
            <Link href="/dashboard/projects/new">
              <Button>New Project</Button>
            </Link>
          ) : null}
        </div>
      ) : null}
    </ProjectsAddonGate>
  );
}
