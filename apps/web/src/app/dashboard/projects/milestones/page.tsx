'use client';

import {
  useProjectMilestones,
  useProjectMilestonesOverview,
  useProjectOptions,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  ColorStatCard,
  EmptyRow,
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
import { AlertTriangle, CheckCircle2, Clock3, Milestone } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ProjectDateRangeFilter } from '../../../../components/projects/project-date-range-filter';
import { ProjectsAddonGate } from '../../../../components/projects/projects-addon-gate';
import {
  getCurrentYearRange,
  type ProjectYearPreset,
} from '../../../../lib/project-date-utils';

const defaultYearRange = getCurrentYearRange();
const limit = 20;

export default function ProjectMilestonesPage() {
  const [page, setPage] = useState(1);
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState(defaultYearRange.dateFrom);
  const [dateTo, setDateTo] = useState(defaultYearRange.dateTo);
  const [yearPreset, setYearPreset] = useState<ProjectYearPreset>('current-year');

  const filterParams = {
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    projectId: projectId || undefined,
  };

  const { data: overview, isLoading: overviewLoading } =
    useProjectMilestonesOverview(filterParams, true);
  const { data, isLoading } = useProjectMilestones(
    {
      page,
      limit,
      ...filterParams,
      status: status || undefined,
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

  function resetFilters() {
    setProjectId('');
    setStatus('');
    setDateFrom(defaultYearRange.dateFrom);
    setDateTo(defaultYearRange.dateTo);
    setYearPreset('current-year');
    setPage(1);
  }

  return (
    <ProjectsAddonGate
      title="Milestones"
      description="Key delivery dates across all projects"
    >
      <div className="mb-6 grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Total milestones"
          value={overviewLoading ? '—' : String(overview?.total ?? 0)}
          hint="In selected date range"
          color="blue"
          icon={<Milestone className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Pending"
          value={overviewLoading ? '—' : String(overview?.pending ?? 0)}
          hint="Awaiting completion"
          color="amber"
          icon={<Clock3 className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Completed"
          value={overviewLoading ? '—' : String(overview?.completed ?? 0)}
          hint="Delivered on time"
          color="emerald"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Overdue"
          value={overviewLoading ? '—' : String(overview?.overdue ?? 0)}
          hint="Past due and pending"
          color="rose"
          icon={<AlertTriangle className="h-5 w-5" />}
        />
      </div>

      <Card className="mb-6">
        <CardBody>
          <div className="grid gap-4 md:grid-cols-2">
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
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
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
              onReset={resetFilters}
            />
          </div>

          <div className="mt-4">
            <Button type="button" variant="secondary" onClick={resetFilters}>
              Reset filters
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Milestone</Th>
                <Th>Project</Th>
                <Th>Due date</Th>
                <Th>Status</Th>
                <Th>Progress</Th>
                <Th>Tasks</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={8} message="Loading milestones…" />
              ) : data?.data.length ? (
                data.data.map((milestone, index) => (
                  <tr key={milestone.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td className="font-medium">
                      <Link
                        href={`/dashboard/projects/milestones/${milestone.id}`}
                        className="text-brand-600 hover:text-brand-700"
                      >
                        {milestone.name}
                      </Link>
                    </Td>
                    <Td>
                      <Link
                        href={`/dashboard/projects/${milestone.projectId}`}
                        className="text-brand-600 hover:text-brand-700"
                      >
                        {milestone.projectName}
                      </Link>
                    </Td>
                    <Td>
                      {milestone.dueDate
                        ? formatDisplayDate(milestone.dueDate)
                        : '—'}
                    </Td>
                    <Td>
                      <Badge
                        tone={
                          milestone.status === 'completed' ? 'green' : 'amber'
                        }
                      >
                        {milestone.status === 'completed'
                          ? 'Completed'
                          : 'Pending'}
                      </Badge>
                    </Td>
                    <Td>{milestone.progressPercent}%</Td>
                    <Td>
                      {milestone.completedTaskCount ?? 0}/
                      {milestone.taskCount ?? 0}
                    </Td>
                    <Td>
                      <Link
                        href={`/dashboard/projects/milestones/${milestone.id}`}
                        className="text-sm font-medium text-brand-600 hover:text-brand-700"
                      >
                        View tasks
                      </Link>
                    </Td>
                  </tr>
                ))
              ) : (
                <EmptyRow colSpan={8} message="No milestones found." />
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
