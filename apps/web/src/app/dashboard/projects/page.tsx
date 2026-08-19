'use client';

import {
  useProjects,
  useProjectsOverview,
} from '@saas/hooks';
import {
  ColorStatCard,
  Card,
  CardBody,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  cn,
  formatDisplayDate,
} from '@saas/ui';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  ListTodo,
  Milestone,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  ProjectPriorityPieChart,
  ProjectStatusDonutChart,
  ProjectTaskStatusBarChart,
  ProjectTaskTrendAreaChart,
} from '../../../components/projects/project-dashboard-charts';
import { ProjectDateRangeFilter } from '../../../components/projects/project-date-range-filter';
import { ProjectsAddonGate } from '../../../components/projects/projects-addon-gate';
import {
  ProjectPriorityBadge,
  ProjectStatusBadge,
} from '../../../components/projects/project-shared';
import {
  getCurrentYearRange,
  type ProjectYearPreset,
} from '../../../lib/project-date-utils';

const quickLinks = [
  {
    title: 'All Projects',
    description: 'Browse and manage your project portfolio',
    href: '/dashboard/projects/list',
  },
  {
    title: 'Task Board',
    description: 'Kanban view across all open tasks',
    href: '/dashboard/projects/board',
  },
  {
    title: 'My Tasks',
    description: 'Tasks assigned to you',
    href: '/dashboard/projects/tasks?mine=1',
  },
  {
    title: 'Milestones',
    description: 'Track key delivery dates',
    href: '/dashboard/projects/milestones',
  },
];

const defaultYearRange = getCurrentYearRange();

function GlassCard({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('glass-card rounded-3xl', className)}>{children}</div>
  );
}

export default function ProjectsDashboardPage() {
  const [dateFrom, setDateFrom] = useState(defaultYearRange.dateFrom);
  const [dateTo, setDateTo] = useState(defaultYearRange.dateTo);
  const [yearPreset, setYearPreset] = useState<ProjectYearPreset>('current-year');

  const dateParams = {
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  };

  const { data: overview, isLoading } = useProjectsOverview(dateParams, true);
  const { data: projects } = useProjects(
    { page: 1, limit: 5, ...dateParams },
    true,
  );

  return (
    <ProjectsAddonGate
      title="Projects"
      description="Plan, track, and deliver property projects with your team"
      action={
        <Link
          href="/dashboard/projects/new"
          className="inline-flex items-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          New Project
        </Link>
      }
    >
      <Card className="mb-6">
        <CardBody>
          <ProjectDateRangeFilter
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFromChange={(value) => {
              setDateFrom(value);
              setYearPreset('all');
            }}
            onDateToChange={(value) => {
              setDateTo(value);
              setYearPreset('all');
            }}
            preset={yearPreset}
            onPresetChange={setYearPreset}
          />
        </CardBody>
      </Card>

      <div className="mb-6 grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Projects"
          value={isLoading ? '—' : String(overview?.totalProjects ?? 0)}
          hint={`${overview?.activeProjects ?? 0} in progress · ${overview?.completedProjects ?? 0} completed`}
          color="blue"
          icon={<FolderKanban className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Tasks"
          value={isLoading ? '—' : String(overview?.totalTasks ?? 0)}
          hint={`${overview?.openTasks ?? 0} open · ${overview?.myOpenTasks ?? 0} assigned to you`}
          color="amber"
          icon={<ListTodo className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Overdue"
          value={
            isLoading
              ? '—'
              : String(
                  (overview?.overdueTasks ?? 0) +
                    (overview?.overdueProjects ?? 0),
                )
          }
          hint={`${overview?.overdueTasks ?? 0} tasks · ${overview?.overdueProjects ?? 0} projects`}
          color="rose"
          icon={<AlertTriangle className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Milestones"
          value={isLoading ? '—' : String(overview?.pendingMilestones ?? 0)}
          hint={`${overview?.upcomingMilestones ?? 0} upcoming in range`}
          color="emerald"
          icon={<Milestone className="h-5 w-5" />}
        />
      </div>

      <div className="mb-8 grid gap-4 lg:grid-cols-2">
        <GlassCard className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Projects by status
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Portfolio health in the selected range
              </p>
            </div>
            <Link
              href="/dashboard/projects/list"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {isLoading ? (
            <div className="flex h-[260px] items-center justify-center text-sm text-slate-500">
              Loading chart…
            </div>
          ) : (
            <ProjectStatusDonutChart items={overview?.projectsByStatus ?? []} />
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Task workload
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Open and completed tasks by status
              </p>
            </div>
            <Link
              href="/dashboard/projects/board"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Board
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {isLoading ? (
            <div className="flex h-[260px] items-center justify-center text-sm text-slate-500">
              Loading chart…
            </div>
          ) : (
            <ProjectTaskStatusBarChart items={overview?.tasksByStatus ?? []} />
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Priority mix
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              How projects are prioritized
            </p>
          </div>
          {isLoading ? (
            <div className="flex h-[260px] items-center justify-center text-sm text-slate-500">
              Loading chart…
            </div>
          ) : (
            <ProjectPriorityPieChart items={overview?.projectsByPriority ?? []} />
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Task activity
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Tasks created vs completed over time
              </p>
            </div>
            <Link
              href="/dashboard/projects/tasks"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Tasks
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {isLoading ? (
            <div className="flex h-[260px] items-center justify-center text-sm text-slate-500">
              Loading chart…
            </div>
          ) : (
            <ProjectTaskTrendAreaChart
              trend={overview?.taskCompletionTrend ?? []}
            />
          )}
        </GlassCard>
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {quickLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            <Card className="h-full transition hover:border-brand-300 hover:shadow-md">
              <CardBody>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {link.title}
                </h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {link.description}
                </p>
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                Recent projects
              </h3>
              <Link
                href="/dashboard/projects/list"
                className="text-sm font-medium text-brand-600"
              >
                View all
              </Link>
            </div>
          </div>
          {projects?.data.length ? (
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Project</Th>
                  <Th>Status</Th>
                  <Th>Priority</Th>
                  <Th>Tasks</Th>
                  <Th>Due</Th>
                </tr>
              </thead>
              <tbody>
                {projects.data.map((project, index) => (
                  <tr key={project.id}>
                    <SerialTd index={index} page={1} pageSize={5} />
                    <Td>
                      <Link
                        href={`/dashboard/projects/${project.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {project.name}
                      </Link>
                      {project.propertyName ? (
                        <p className="text-xs text-slate-500">
                          {project.propertyName}
                        </p>
                      ) : null}
                    </Td>
                    <Td>
                      <ProjectStatusBadge status={project.status} />
                    </Td>
                    <Td>
                      <ProjectPriorityBadge priority={project.priority} />
                    </Td>
                    <Td>
                      {project.completedTaskCount}/{project.taskCount}
                    </Td>
                    <Td>
                      {project.dueDate
                        ? formatDisplayDate(project.dueDate)
                        : '—'}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <div className="px-5 py-8 text-center text-sm text-slate-500">
              No projects in this date range.{' '}
              <Link
                href="/dashboard/projects/new"
                className="font-medium text-brand-600"
              >
                Create your first project
              </Link>
              .
            </div>
          )}
        </CardBody>
      </Card>

      {overview?.completedProjects ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-emerald-600">
          <CheckCircle2 className="h-4 w-4" />
          {overview.completedProjects} completed project
          {overview.completedProjects === 1 ? '' : 's'}
        </div>
      ) : null}
    </ProjectsAddonGate>
  );
}
