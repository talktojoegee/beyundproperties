'use client';

import type { ProjectMilestoneDetailDto } from '@saas/types';
import {
  Badge,
  Card,
  CardBody,
  ColorStatCard,
  EmptyRow,
  RichTextContent,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatDisplayDate,
} from '@saas/ui';
import { Calendar, CheckCircle2, ListTodo, Milestone } from 'lucide-react';
import Link from 'next/link';
import {
  ProjectPriorityBadge,
  ProjectTaskStatusBadge,
} from './project-shared';

export function ProjectMilestoneDetailView({
  milestone,
}: {
  milestone: ProjectMilestoneDetailDto;
}) {
  const openTasks = milestone.tasks.filter(
    (task) => task.status !== 'done',
  ).length;
  const completedTasks = milestone.tasks.filter(
    (task) => task.status === 'done',
  ).length;

  return (
    <div className="space-y-6">
      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {milestone.name}
                </h2>
                <Badge
                  tone={milestone.status === 'completed' ? 'green' : 'amber'}
                >
                  {milestone.status === 'completed' ? 'Completed' : 'Pending'}
                </Badge>
              </div>
              {milestone.projectName ? (
                <p className="mt-2 text-sm text-slate-500">
                  Part of{' '}
                  <Link
                    href={`/dashboard/projects/${milestone.projectId}`}
                    className="font-medium text-brand-600 hover:text-brand-700"
                  >
                    {milestone.projectName}
                  </Link>
                </p>
              ) : null}
            </div>
            <div className="text-right text-sm text-slate-500">
              <p>
                Due{' '}
                {milestone.dueDate
                  ? formatDisplayDate(milestone.dueDate)
                  : '—'}
              </p>
              {milestone.completedAt ? (
                <p className="mt-1">
                  Completed {formatDisplayDate(milestone.completedAt)}
                </p>
              ) : null}
            </div>
          </div>

          {milestone.description ? (
            <RichTextContent
              html={milestone.description}
              className="text-sm text-slate-600 dark:text-slate-300"
            />
          ) : null}

          <div className="space-y-2">
            <div className="flex justify-between text-sm text-slate-500">
              <span>Milestone progress</span>
              <span>{milestone.progressPercent}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${milestone.progressPercent}%` }}
              />
            </div>
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <ColorStatCard
          label="Linked tasks"
          value={String(milestone.tasks.length)}
          hint="Assigned to this milestone"
          color="blue"
          icon={<ListTodo className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Open"
          value={String(openTasks)}
          hint="Still in progress"
          color="amber"
          icon={<Milestone className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Completed"
          value={String(completedTasks)}
          hint="Marked done"
          color="emerald"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-700">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Linked tasks
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Tasks assigned or tied to this milestone
            </p>
          </div>
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Task</Th>
                <Th>Status</Th>
                <Th>Priority</Th>
                <Th>Assignees</Th>
                <Th>Due</Th>
              </tr>
            </thead>
            <tbody>
              {milestone.tasks.length ? (
                milestone.tasks.map((task, index) => (
                  <tr key={task.id}>
                    <SerialTd
                      index={index}
                      page={1}
                      pageSize={milestone.tasks.length}
                    />
                    <Td>
                      <Link
                        href={`/dashboard/projects/${milestone.projectId}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {task.title}
                      </Link>
                      {task.description ? (
                        <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                          {task.description.replace(/<[^>]+>/g, '')}
                        </p>
                      ) : null}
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
                      {task.dueDate ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {formatDisplayDate(task.dueDate)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </Td>
                  </tr>
                ))
              ) : (
                <EmptyRow
                  colSpan={6}
                  message="No tasks linked to this milestone yet."
                />
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
