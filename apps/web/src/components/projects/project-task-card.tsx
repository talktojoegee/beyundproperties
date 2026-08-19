'use client';

import type { ProjectTaskDto } from '@saas/types';
import { cn, formatDisplayDate } from '@saas/ui';
import { Calendar, CheckCircle2, Flag, Milestone, User, UserPlus } from 'lucide-react';
import { ProjectPriorityBadge, ProjectTaskStatusBadge } from './project-shared';

function MetaItem({
  icon: Icon,
  label,
}: {
  icon: typeof User;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="h-3.5 w-3.5 shrink-0 opacity-70" />
      {label}
    </span>
  );
}

export function ProjectTaskCard({
  task,
  compact = false,
  actions,
}: {
  task: ProjectTaskDto;
  compact?: boolean;
  actions?: React.ReactNode;
}) {
  const isDone = task.status === 'done';

  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/60',
        compact ? 'rounded-xl px-4 py-3 shadow-none' : 'p-4',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4
              className={cn(
                'font-semibold text-slate-900 dark:text-slate-100',
                compact && 'text-sm',
                isDone && 'text-slate-500 line-through',
              )}
            >
              {task.title}
            </h4>
            <ProjectTaskStatusBadge status={task.status} />
            <ProjectPriorityBadge priority={task.priority} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 sm:text-sm">
            <MetaItem
              icon={User}
              label={
                task.assigneeNames.length
                  ? task.assigneeNames.join(', ')
                  : 'Unassigned'
              }
            />
            {task.assignedByName ? (
              <MetaItem icon={UserPlus} label={`Assigned by ${task.assignedByName}`} />
            ) : null}
            {task.milestoneName ? (
              <MetaItem icon={Milestone} label={task.milestoneName} />
            ) : null}
            {task.startDate ? (
              <MetaItem
                icon={Calendar}
                label={`Start ${formatDisplayDate(task.startDate)}`}
              />
            ) : null}
            {task.dueDate ? (
              <MetaItem
                icon={Flag}
                label={`Due ${formatDisplayDate(task.dueDate)}`}
              />
            ) : null}
            {task.status === 'done' && task.completedByName ? (
              <MetaItem
                icon={CheckCircle2}
                label={`Completed by ${task.completedByName}${
                  task.completedAt
                    ? ` on ${formatDisplayDate(task.completedAt.slice(0, 10))}`
                    : ''
                }`}
              />
            ) : null}
          </div>
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
