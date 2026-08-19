import type { ProjectSummaryDto } from '@saas/types';
import { Card, CardBody, cn, CurrencyDisplay, formatDisplayDate } from '@saas/ui';
import { Building2, Calendar, ListTodo, Users } from 'lucide-react';
import Link from 'next/link';
import {
  ProjectPriorityBadge,
  ProjectStatusBadge,
} from './project-shared';

function getProgressPercent(project: ProjectSummaryDto) {
  return project.progressPercent;
}

function isOverdue(project: ProjectSummaryDto) {
  if (!project.dueDate) return false;
  if (project.status === 'completed' || project.status === 'cancelled') {
    return false;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${project.dueDate}T00:00:00`) < today;
}

export function ProjectCard({ project }: { project: ProjectSummaryDto }) {
  const progress = getProgressPercent(project);
  const overdue = isOverdue(project);

  return (
    <Link href={`/dashboard/projects/${project.id}`} className="block h-full">
      <Card
        className={cn(
          'h-full transition hover:border-brand-300 hover:shadow-md dark:hover:border-brand-700',
          overdue && 'border-rose-200 dark:border-rose-900/50',
        )}
      >
        <CardBody className="flex h-full flex-col gap-4">
          <div
            className="h-1.5 rounded-full"
            style={{ backgroundColor: project.color ?? '#3b82f6' }}
          />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate font-semibold text-slate-900 dark:text-slate-100">
                {project.name}
              </h3>
              {project.code ? (
                <p className="mt-0.5 text-xs text-slate-500">{project.code}</p>
              ) : null}
            </div>
            <ProjectStatusBadge status={project.status} />
          </div>

          {project.propertyName ? (
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="truncate">{project.propertyName}</span>
            </div>
          ) : null}

          {project.managerName ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Manager: <span className="font-medium">{project.managerName}</span>
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <ProjectPriorityBadge priority={project.priority} />
            {overdue ? (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                Overdue
              </span>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <ListTodo className="h-3.5 w-3.5" />
                Progress
              </span>
              <span>
                {project.taskCount
                  ? `${project.completedTaskCount}/${project.taskCount} tasks`
                  : 'No tasks'}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${progress}%`,
                  backgroundColor: project.color ?? '#3b82f6',
                }}
              />
            </div>
          </div>

          {project.estimatedCost != null ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Est.{' '}
              <CurrencyDisplay
                amount={project.estimatedCost}
                currency={project.currency}
              />
              {project.actualCost != null ? (
                <>
                  {' '}
                  · Actual{' '}
                  <CurrencyDisplay
                    amount={project.actualCost}
                    currency={project.currency}
                  />
                </>
              ) : null}
            </p>
          ) : null}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-sm text-slate-500 dark:border-slate-800">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {project.dueDate ? formatDisplayDate(project.dueDate) : 'No due date'}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              {project.memberCount}
            </span>
          </div>
        </CardBody>
      </Card>
    </Link>
  );
}
