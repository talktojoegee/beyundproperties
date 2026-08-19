'use client';

import {
  useProjectOptions,
  useProjectTaskBoard,
  useUpdateProjectTask,
  useUpdateProjectTaskStatus,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  getProjectStatusLabel,
  PROJECT_TASK_STATUSES,
} from '@saas/constants';
import type { ProjectBoardColumnDto, ProjectTaskDto } from '@saas/types';
import { Badge, Button, Label, SearchableSelect, cn, formatDisplayDate } from '@saas/ui';
import { useQueryClient } from '@tanstack/react-query';
import { FolderKanban, GripVertical, Inbox, X } from 'lucide-react';
import Link from 'next/link';
import { DragEvent, useMemo, useRef, useState } from 'react';
import { ProjectDateRangeFilter } from '../../../../components/projects/project-date-range-filter';
import { ProjectPriorityBadge } from '../../../../components/projects/project-shared';
import { ProjectsAddonGate } from '../../../../components/projects/projects-addon-gate';
import {
  getCurrentYearRange,
  type ProjectYearPreset,
} from '../../../../lib/project-date-utils';
import {
  getTaskStatusBadgeTone,
  getTaskStatusGlassAccent,
} from '../../../../lib/project-utils';

const TASK_DRAG_TYPE = 'application/project-task-id';
const defaultYearRange = getCurrentYearRange();

function BoardColumnSkeleton() {
  return (
    <div className="min-w-[300px] flex-1">
      <div className="glass-card flex h-[calc(100dvh-13rem)] min-h-[420px] max-h-[720px] animate-pulse flex-col overflow-hidden rounded-3xl">
        <div className="border-b border-white/40 px-5 py-4 dark:border-white/5">
          <div className="h-6 w-28 rounded-full bg-white/50 dark:bg-white/10" />
        </div>
        <div className="flex-1 space-y-3 overflow-hidden p-4">
          <div className="h-28 rounded-2xl bg-white/80 dark:bg-slate-800/60" />
          <div className="h-28 rounded-2xl bg-white/80 dark:bg-slate-800/60" />
        </div>
      </div>
    </div>
  );
}

function optimisticallyMoveTask(
  board: ProjectBoardColumnDto[],
  taskId: string,
  status: string,
): ProjectBoardColumnDto[] {
  const task = board
    .flatMap((column) => column.tasks)
    .find((item) => item.id === taskId);
  if (!task) {
    return board;
  }

  const updatedTask = { ...task, status };

  return board.map((column) => {
    const tasks = column.tasks.filter((item) => item.id !== taskId);
    const wasInColumn = tasks.length !== column.tasks.length;
    if (column.status === status) {
      return {
        ...column,
        tasks: [...tasks, updatedTask],
        total: column.total + (wasInColumn ? 0 : 1),
        hasMore: column.hasMore,
      };
    }
    return {
      ...column,
      tasks,
      total: Math.max(0, column.total - (wasInColumn ? 1 : 0)),
    };
  });
}

export default function ProjectBoardPage() {
  const [projectId, setProjectId] = useState('');
  const [dateFrom, setDateFrom] = useState(defaultYearRange.dateFrom);
  const [dateTo, setDateTo] = useState(defaultYearRange.dateTo);
  const [yearPreset, setYearPreset] = useState<ProjectYearPreset>('current-year');
  const [columnLimit, setColumnLimit] = useState(20);
  const boardProjectId = projectId || undefined;
  const boardParams = {
    projectId: boardProjectId,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    limit: columnLimit,
  };
  const queryClient = useQueryClient();
  const { data: projects } = useProjectOptions(true);
  const { data: board, isLoading } = useProjectTaskBoard(boardParams, true);
  const updateTask = useUpdateProjectTask();
  const updateTaskStatus = useUpdateProjectTaskStatus();
  const [error, setError] = useState<string | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const isDraggingRef = useRef(false);

  const boardQueryKey = ['projects', 'board', boardParams] as const;

  const projectOptions = useMemo(
    () => [
      {
        value: '',
        label: 'All projects',
        description: 'Show tasks from every active project',
      },
      ...(projects ?? []).map((project) => ({
        value: project.id,
        label: project.name,
        description:
          [project.code, getProjectStatusLabel(project.status)]
            .filter(Boolean)
            .join(' · ') || 'Active project',
      })),
    ],
    [projects],
  );

  const selectedProject = useMemo(
    () => (projects ?? []).find((project) => project.id === projectId),
    [projectId, projects],
  );

  const visibleTaskCount = useMemo(
    () => board?.reduce((total, column) => total + (column.total ?? column.tasks.length), 0) ?? 0,
    [board],
  );
  const canLoadMore = board?.some((column) => column.hasMore) ?? false;

  async function handleMove(task: ProjectTaskDto, status: string) {
    if (!board || task.status === status) {
      return;
    }

    setError(null);

    const previousBoard = board;
    queryClient.setQueryData<ProjectBoardColumnDto[]>(
      boardQueryKey,
      optimisticallyMoveTask(board, task.id, status),
    );

    try {
      if (task.canUpdateStatus) {
        await updateTaskStatus.mutateAsync({
          id: task.id,
          status: status as never,
        });
      } else {
        await updateTask.mutateAsync({
          id: task.id,
          input: { status: status as never },
        });
      }
    } catch (moveError) {
      queryClient.setQueryData(boardQueryKey, previousBoard);
      setError(
        moveError instanceof ApiError
          ? moveError.message
          : 'Failed to move task',
      );
    }
  }

  function handleDragStart(event: DragEvent<HTMLDivElement>, taskId: string) {
    isDraggingRef.current = true;
    setDraggedTaskId(taskId);
    event.dataTransfer.setData(TASK_DRAG_TYPE, taskId);
    event.dataTransfer.effectAllowed = 'move';
  }

  function handleDragEnd() {
    setDraggedTaskId(null);
    setDragOverStatus(null);
    window.setTimeout(() => {
      isDraggingRef.current = false;
    }, 0);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>, status: string) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOverStatus(status);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, status: string) {
    event.preventDefault();
    const taskId = event.dataTransfer.getData(TASK_DRAG_TYPE);
    setDragOverStatus(null);
    setDraggedTaskId(null);

    if (!taskId || !board) {
      return;
    }

    const task = board
      .flatMap((column) => column.tasks)
      .find((item) => item.id === taskId);

    if (task) {
      void handleMove(task, status);
    }
  }

  return (
    <ProjectsAddonGate
      title="Task Board"
      description="Drag tasks between columns or use the status selector"
    >
      <div className="glass-card mb-5 overflow-hidden rounded-3xl ring-1 ring-white/40 dark:ring-white/10">
        <div className="flex flex-col gap-4 border-b border-white/40 px-5 py-4 dark:border-white/5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/60 text-brand-600 shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-brand-400">
              <FolderKanban className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Project scope
              </p>
              <p className="mt-0.5 text-sm text-slate-500">
                {selectedProject
                  ? `Viewing tasks for ${selectedProject.name}`
                  : 'Browse tasks across your entire portfolio'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {selectedProject ? (
              <Badge tone="brand" className="max-w-[220px] truncate">
                {selectedProject.name}
              </Badge>
            ) : (
              <Badge tone="gray">All projects</Badge>
            )}
            {!isLoading ? (
              <span className="rounded-full border border-white/50 bg-white/50 px-3 py-1 text-xs font-medium text-slate-600 backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                {visibleTaskCount} task{visibleTaskCount === 1 ? '' : 's'}
              </span>
            ) : null}
            {canLoadMore ? (
              <Button
                type="button"
                variant="outline"
                className="shrink-0"
                onClick={() => setColumnLimit((current) => Math.min(100, current + 20))}
              >
                Load more
              </Button>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-4 px-5 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1 sm:max-w-xl">
              <Label htmlFor="board-project-filter">Filter by project</Label>
              <SearchableSelect
                id="board-project-filter"
                value={projectId}
                onChange={(value) => {
                  setProjectId(value);
                  setColumnLimit(20);
                }}
                options={projectOptions}
                placeholder="All projects"
                searchPlaceholder="Search projects…"
                emptyMessage="No matching projects"
              />
            </div>
            {projectId ? (
              <Button
                type="button"
                variant="outline"
                className="shrink-0"
                onClick={() => setProjectId('')}
              >
                <X className="h-4 w-4" />
                Clear project
              </Button>
            ) : null}
          </div>
          <ProjectDateRangeFilter
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFromChange={(value) => {
              setDateFrom(value);
              setYearPreset('all');
              setColumnLimit(20);
            }}
            onDateToChange={(value) => {
              setDateTo(value);
              setYearPreset('all');
              setColumnLimit(20);
            }}
            preset={yearPreset}
            onPresetChange={setYearPreset}
          />
        </div>
      </div>

      {error ? (
        <p className="mb-4 rounded-2xl border border-rose-200/60 bg-rose-50/80 px-4 py-3 text-sm text-rose-700 backdrop-blur-sm dark:border-rose-500/20 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      {isLoading ? (
        <div className="flex gap-5 overflow-x-auto pb-6">
          {Array.from({ length: 4 }).map((_, index) => (
            <BoardColumnSkeleton key={index} />
          ))}
        </div>
      ) : (
        <div className="flex gap-5 overflow-x-auto pb-6">
          {board?.map((column) => {
            const accent = getTaskStatusGlassAccent(column.status);
            const isDropTarget = dragOverStatus === column.status;

            return (
              <div key={column.status} className="min-w-[300px] flex-1">
                <div
                  className={cn(
                    'glass-card group relative flex h-[calc(100dvh-13rem)] min-h-[420px] max-h-[720px] flex-col overflow-hidden rounded-3xl ring-1 transition-all duration-300 ease-out',
                    accent.ring,
                    isDropTarget &&
                      'ring-2 ring-brand-500/60 shadow-[0_0_0_4px_rgba(192,0,0,0.08)]',
                  )}
                >
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent opacity-80',
                      accent.glow,
                    )}
                  />
                  <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/30 blur-2xl dark:bg-white/5" />

                  <div className="relative shrink-0 border-b border-white/40 px-5 py-4 dark:border-white/5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            'h-2.5 w-2.5 shrink-0 rounded-full shadow-lg',
                            accent.dot,
                          )}
                        />
                        <Badge tone={getTaskStatusBadgeTone(column.status)}>
                          {column.label}
                        </Badge>
                      </div>
                      <span className="flex h-7 min-w-7 items-center justify-center rounded-full border border-white/50 bg-white/50 px-2 text-xs font-semibold tabular-nums text-slate-600 backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                        {column.total ?? column.tasks.length}
                      </span>
                    </div>
                  </div>

                  <div
                    className={cn(
                      'relative min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-4 transition-colors',
                      isDropTarget && 'bg-brand-500/5',
                    )}
                    onDragOver={(event) =>
                      handleDragOver(event, column.status)
                    }
                    onDragEnter={(event) =>
                      handleDragOver(event, column.status)
                    }
                    onDragLeave={(event) => {
                      if (
                        event.currentTarget.contains(
                          event.relatedTarget as Node | null,
                        )
                      ) {
                        return;
                      }
                      setDragOverStatus(null);
                    }}
                    onDrop={(event) => handleDrop(event, column.status)}
                  >
                    <div className="flex min-h-full flex-col gap-3">
                      {column.tasks.length === 0 ? (
                        <div
                          className={cn(
                            'pipeline-empty-state flex flex-1 flex-col items-center justify-center rounded-2xl px-4 py-10 text-center transition-colors',
                            isDropTarget &&
                              'border-brand-400/50 bg-brand-50/40 dark:bg-brand-950/20',
                          )}
                        >
                          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-slate-500 shadow-sm dark:border-white/10 dark:bg-slate-800 dark:text-slate-400">
                            <Inbox className="h-5 w-5" />
                          </div>
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {isDropTarget ? 'Drop task here' : 'No tasks yet'}
                          </p>
                          <p className="mt-1 max-w-[200px] text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            {isDropTarget
                              ? 'Release to move the task into this column'
                              : 'Tasks moved here will appear in this column'}
                          </p>
                        </div>
                      ) : (
                        column.tasks.map((task) => {
                          const isDragging = draggedTaskId === task.id;

                          return (
                            <div
                              key={task.id}
                              draggable
                              onDragStart={(event) =>
                                handleDragStart(event, task.id)
                              }
                              onDragEnd={handleDragEnd}
                              className={cn(
                                'pipeline-lead-card group/task relative cursor-grab overflow-hidden rounded-2xl border-l-[3px] p-4 transition-all duration-200 active:cursor-grabbing',
                                accent.border,
                                isDragging &&
                                  'scale-[0.98] opacity-50 shadow-none ring-2 ring-brand-400/40',
                              )}
                            >
                              <div className="relative space-y-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div
                                    className="flex shrink-0 cursor-grab items-center pt-0.5 text-slate-400 active:cursor-grabbing dark:text-slate-500"
                                    aria-hidden
                                  >
                                    <GripVertical className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <Link
                                      href={`/dashboard/projects/${task.projectId}`}
                                      draggable={false}
                                      onClick={(event) => {
                                        if (isDraggingRef.current) {
                                          event.preventDefault();
                                        }
                                      }}
                                      className="block text-[15px] font-semibold leading-snug text-slate-900 transition-colors hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                                    >
                                      {task.title}
                                    </Link>
                                    {task.projectName ? (
                                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                                        {task.projectName}
                                      </p>
                                    ) : null}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <ProjectPriorityBadge priority={task.priority} />
                                  {task.milestoneName ? (
                                    <span className="text-xs text-slate-500">
                                      {task.milestoneName}
                                    </span>
                                  ) : null}
                                </div>

                                <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
                                  <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Assignees
                                  </span>
                                  <span className="max-w-[60%] truncate text-right text-sm text-slate-700 dark:text-slate-200">
                                    {task.assigneeNames.length
                                      ? task.assigneeNames.join(', ')
                                      : 'Unassigned'}
                                  </span>
                                </div>

                                {task.dueDate ? (
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                      Due
                                    </span>
                                    <span className="text-sm font-medium tabular-nums text-slate-700 dark:text-slate-200">
                                      {formatDisplayDate(task.dueDate)}
                                    </span>
                                  </div>
                                ) : null}

                                <div>
                                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Status
                                  </label>
                                  <select
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 shadow-sm transition focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                                    value={task.status}
                                    onMouseDown={(event) =>
                                      event.stopPropagation()
                                    }
                                    onChange={(event) =>
                                      void handleMove(task, event.target.value)
                                    }
                                  >
                                    {PROJECT_TASK_STATUSES.filter(
                                      (item) => item.value !== 'cancelled',
                                    ).map((item) => (
                                      <option key={item.value} value={item.value}>
                                        {item.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ProjectsAddonGate>
  );
}
