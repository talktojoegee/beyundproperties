'use client';

import { useProjectSchedule } from '@saas/hooks';
import type {
  ProjectScheduleDto,
  ProjectScheduleTaskDto,
} from '@saas/types';
import { getProjectTaskStatusLabel } from '@saas/constants';
import {
  Badge,
  Card,
  CardBody,
  cn,
  formatDisplayDate,
  Tooltip,
} from '@saas/ui';
import { useMemo } from 'react';

const MAX_SPAN_DAYS = 548;
const DAY_MS = 86_400_000;

type TimelineUnit = 'day' | 'week' | 'month';

type TimelineColumn = {
  key: string;
  start: Date;
  end: Date;
  label: string;
  sublabel: string;
};

type GanttRow = {
  id: string;
  kind: 'milestone' | 'task';
  label: string;
  status: string;
  start: Date | null;
  end: Date | null;
  progressPercent?: number;
  milestoneName?: string | null;
};

function parseDay(value: string | null | undefined) {
  if (!value) return null;
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

function diffDays(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);
}

function toKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function clampRange(start: Date, end: Date) {
  const span = diffDays(start, end);
  if (span <= MAX_SPAN_DAYS) {
    return { start, end };
  }
  const today = startOfDay(new Date());
  if (today >= start && today <= end) {
    return { start: addDays(today, -90), end: addDays(today, MAX_SPAN_DAYS - 90) };
  }
  return { start, end: addDays(start, MAX_SPAN_DAYS) };
}

function unitForSpan(spanDays: number): TimelineUnit {
  if (spanDays <= 45) return 'day';
  if (spanDays <= 180) return 'week';
  return 'month';
}

function buildColumns(start: Date, end: Date, unit: TimelineUnit): TimelineColumn[] {
  const columns: TimelineColumn[] = [];
  const cursor = new Date(start);

  while (cursor <= end) {
    const colStart = new Date(cursor);
    let colEnd: Date;
    let label: string;
    let sublabel: string;

    if (unit === 'day') {
      colEnd = colStart;
      label = String(colStart.getDate());
      sublabel = colStart.toLocaleDateString('en-GB', { weekday: 'short' });
      cursor.setDate(cursor.getDate() + 1);
    } else if (unit === 'week') {
      colEnd = addDays(colStart, 6);
      if (colEnd > end) colEnd = end;
      label = `${colStart.getDate()}-${colEnd.getDate()}`;
      sublabel = colStart.toLocaleDateString('en-GB', { month: 'short' });
      cursor.setDate(cursor.getDate() + 7);
    } else {
      colEnd = new Date(colStart.getFullYear(), colStart.getMonth() + 1, 0);
      if (colEnd < colStart) colEnd = colStart;
      if (colEnd > end) colEnd = end;
      label = colStart.toLocaleDateString('en-GB', { month: 'short' });
      sublabel = String(colStart.getFullYear());
      cursor.setMonth(cursor.getMonth() + 1, 1);
    }

    columns.push({
      key: toKey(colStart),
      start: colStart,
      end: colEnd,
      label,
      sublabel,
    });
  }

  return columns;
}

function barStyle(start: Date | null, end: Date | null, rangeStart: Date, totalDays: number) {
  if (!start && !end) return null;
  const barStart = start ?? end!;
  const barEnd = end ?? start!;
  const left = Math.max(0, diffDays(rangeStart, barStart));
  const right = Math.min(totalDays - 1, diffDays(rangeStart, barEnd));
  if (right < 0 || left > totalDays - 1) return null;
  const widthDays = Math.max(1, right - Math.max(0, left) + 1);
  return {
    left: `${(Math.max(0, left) / totalDays) * 100}%`,
    width: `${(widthDays / totalDays) * 100}%`,
  };
}

function statusBarClass(status: string, kind: GanttRow['kind']) {
  if (kind === 'milestone') {
    return status === 'completed'
      ? 'bg-emerald-500'
      : 'bg-violet-500';
  }
  if (status === 'done') return 'bg-emerald-500';
  if (status === 'in_progress') return 'bg-brand-600';
  if (status === 'review') return 'bg-amber-500';
  return 'bg-slate-400';
}

function formatGanttDay(date: Date | null) {
  return date ? formatDisplayDate(toKey(date)) : 'Not set';
}

function durationLabel(start: Date | null, end: Date | null) {
  if (!start && !end) return null;
  const days = diffDays(start ?? end!, end ?? start!) + 1;
  return `${days} day${days === 1 ? '' : 's'}`;
}

function isOverdue(row: GanttRow) {
  if (!row.end) return false;
  if (row.kind === 'milestone') return row.status !== 'completed' && row.end < startOfDay(new Date());
  return !['done', 'cancelled'].includes(row.status) && row.end < startOfDay(new Date());
}

function statusTone(status: string, kind: GanttRow['kind']) {
  if (kind === 'milestone') {
    return status === 'completed'
      ? 'bg-emerald-500/20 text-emerald-300'
      : 'bg-violet-500/20 text-violet-200';
  }
  if (status === 'done') return 'bg-emerald-500/20 text-emerald-300';
  if (status === 'in_progress') return 'bg-sky-500/20 text-sky-300';
  if (status === 'review') return 'bg-amber-500/20 text-amber-200';
  return 'bg-white/10 text-slate-300';
}

function GanttTooltipContent({ row }: { row: GanttRow }) {
  const statusLabel =
    row.kind === 'milestone'
      ? row.status === 'completed'
        ? 'Completed'
        : 'Pending'
      : (getProjectTaskStatusLabel(row.status) ?? row.status);
  const duration = durationLabel(row.start, row.end);
  const overdue = isOverdue(row);

  return (
    <div className="min-w-[14rem] space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          {row.kind === 'milestone' ? 'Milestone' : 'Task'}
        </span>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[10px] font-semibold',
            statusTone(row.status, row.kind),
          )}
        >
          {statusLabel}
        </span>
      </div>
      <p className="text-sm font-semibold leading-snug text-white">{row.label}</p>
      <div className="space-y-1.5 border-t border-white/10 pt-2.5 text-[11px]">
        {row.kind === 'milestone' ? (
          <TooltipMetaRow label="Due" value={formatGanttDay(row.end)} />
        ) : (
          <>
            <TooltipMetaRow label="Start" value={formatGanttDay(row.start)} />
            <TooltipMetaRow label="Due" value={formatGanttDay(row.end)} />
          </>
        )}
        {duration ? <TooltipMetaRow label="Duration" value={duration} /> : null}
        {row.kind === 'milestone' && row.progressPercent != null ? (
          <TooltipMetaRow label="Progress" value={`${row.progressPercent}%`} />
        ) : null}
        {row.milestoneName ? (
          <TooltipMetaRow label="Milestone" value={row.milestoneName} />
        ) : null}
      </div>
      {overdue ? (
        <p className="rounded-lg bg-rose-500/15 px-2 py-1 text-[11px] font-medium text-rose-200">
          Past due
        </p>
      ) : null}
    </div>
  );
}

function TooltipMetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-slate-400">{label}</span>
      <span className="text-right font-medium text-slate-100">{value}</span>
    </div>
  );
}

function buildRows(schedule: ProjectScheduleDto): {
  rows: GanttRow[];
  unscheduled: GanttRow[];
} {
  const tasksByMilestone = new Map<string | null, ProjectScheduleTaskDto[]>();
  for (const task of schedule.tasks) {
    const key = task.milestoneId;
    const list = tasksByMilestone.get(key) ?? [];
    list.push(task);
    tasksByMilestone.set(key, list);
  }

  const rows: GanttRow[] = [];
  const unscheduled: GanttRow[] = [];

  function pushTask(task: ProjectScheduleTaskDto) {
    const row: GanttRow = {
      id: task.id,
      kind: 'task',
      label: task.title,
      status: task.status,
      start: parseDay(task.startDate),
      end: parseDay(task.dueDate),
      milestoneName: task.milestoneName,
    };
    if (row.start || row.end) rows.push(row);
    else unscheduled.push(row);
  }

  for (const milestone of schedule.milestones) {
    const due = parseDay(milestone.dueDate);
    rows.push({
      id: milestone.id,
      kind: 'milestone',
      label: milestone.name,
      status: milestone.status,
      start: due,
      end: due,
      progressPercent: milestone.progressPercent,
    });
    for (const task of tasksByMilestone.get(milestone.id) ?? []) {
      pushTask(task);
    }
  }

  for (const task of tasksByMilestone.get(null) ?? []) {
    pushTask(task);
  }

  return { rows, unscheduled };
}

function collectBounds(
  schedule: ProjectScheduleDto,
  rows: GanttRow[],
) {
  const dates: Date[] = [];
  const projectStart = parseDay(schedule.startDate);
  const projectEnd = parseDay(schedule.dueDate);
  if (projectStart) dates.push(projectStart);
  if (projectEnd) dates.push(projectEnd);
  for (const row of rows) {
    if (row.start) dates.push(row.start);
    if (row.end) dates.push(row.end);
  }
  const today = startOfDay(new Date());
  if (!dates.length) {
    return { start: addDays(today, -7), end: addDays(today, 21) };
  }
  dates.sort((a, b) => a.getTime() - b.getTime());
  return clampRange(addDays(dates[0], -2), addDays(dates[dates.length - 1], 2));
}

function GanttLegend() {
  const items = [
    { label: 'To do', className: 'bg-slate-400' },
    { label: 'In progress', className: 'bg-brand-600' },
    { label: 'In review', className: 'bg-amber-500' },
    { label: 'Done', className: 'bg-emerald-500' },
    { label: 'Milestone', className: 'bg-violet-500' },
    { label: 'Today', className: 'bg-rose-500' },
  ];
  return (
    <div className="flex flex-wrap gap-3 text-xs text-slate-500">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span className={cn('h-2 w-3 rounded-sm', item.className)} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export function ProjectGanttChart({ projectId }: { projectId: string }) {
  const { data, isLoading, isError } = useProjectSchedule(projectId, true);

  const model = useMemo(() => {
    if (!data) return null;
    const { rows, unscheduled } = buildRows(data);
    const range = collectBounds(data, rows);
    const spanDays = diffDays(range.start, range.end) + 1;
    const unit = unitForSpan(spanDays);
    const columns = buildColumns(range.start, range.end, unit);
    const today = startOfDay(new Date());
    const todayOffset = diffDays(range.start, today);
    const todayLeft =
      todayOffset >= 0 && todayOffset < spanDays
        ? `${((todayOffset + 0.5) / spanDays) * 100}%`
        : null;
    return {
      rows,
      unscheduled,
      range,
      spanDays,
      unit,
      columns,
      todayLeft,
      colWidth: unit === 'day' ? 36 : unit === 'week' ? 64 : 92,
    };
  }, [data]);

  if (isLoading) {
    return (
      <Card>
        <CardBody className="py-16 text-center text-sm text-slate-500">
          Loading schedule…
        </CardBody>
      </Card>
    );
  }

  if (isError || !data || !model) {
    return (
      <Card>
        <CardBody className="py-16 text-center text-sm text-slate-500">
          Unable to load the project schedule.
        </CardBody>
      </Card>
    );
  }

  const timelineWidth = model.columns.length * model.colWidth;

  return (
    <Card className="overflow-hidden">
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Gantt chart
            </h3>
            <p className="text-sm text-slate-500">
              {formatDisplayDate(data.startDate)} → {formatDisplayDate(data.dueDate)}
              {data.tasks.length >= 200
                ? ' · Showing the first 200 scheduled tasks'
                : ''}
            </p>
          </div>
          <GanttLegend />
        </div>

        {model.rows.length ? (
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="max-h-[36rem] overflow-auto">
              <div
                className="grid min-w-full"
                style={{ gridTemplateColumns: `16rem ${timelineWidth}px` }}
              >
                <div className="sticky left-0 top-0 z-30 border-b border-r border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                  Work item
                </div>
                <div className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
                  <div className="relative flex" style={{ width: timelineWidth }}>
                    {model.columns.map((column) => (
                      <Tooltip
                        key={column.key}
                        className="w-auto shrink-0"
                        content={
                          <div className="space-y-1">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                              {model.unit === 'day'
                                ? 'Day'
                                : model.unit === 'week'
                                  ? 'Week'
                                  : 'Month'}
                            </p>
                            <p className="font-medium text-white">
                              {formatDisplayDate(toKey(column.start))}
                              {toKey(column.start) !== toKey(column.end)
                                ? ` → ${formatDisplayDate(toKey(column.end))}`
                                : ''}
                            </p>
                          </div>
                        }
                      >
                        <div
                          className="border-l border-slate-200 px-1 py-1 text-center dark:border-slate-800"
                          style={{ width: model.colWidth }}
                        >
                          <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                            {column.label}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {column.sublabel}
                          </div>
                        </div>
                      </Tooltip>
                    ))}
                    {model.todayLeft ? (
                      <div
                        className="pointer-events-none absolute inset-y-0 z-[1] w-px bg-rose-500"
                        style={{ left: model.todayLeft }}
                      />
                    ) : null}
                  </div>
                </div>

                {model.rows.map((row) => {
                  const style = barStyle(
                    row.start,
                    row.end,
                    model.range.start,
                    model.spanDays,
                  );
                  return (
                    <GanttRowView
                      key={row.id}
                      row={row}
                      style={style}
                      todayLeft={model.todayLeft}
                      timelineWidth={timelineWidth}
                      columns={model.columns}
                      colWidth={model.colWidth}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">
            Add task dates or milestone due dates to see the timeline.
          </p>
        )}

        {model.unscheduled.length ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-4 dark:border-slate-700">
            <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              Not on the timeline
            </p>
            <p className="mb-3 text-xs text-slate-500">
              These tasks have no start or due date yet.
            </p>
            <div className="flex flex-wrap gap-2">
              {model.unscheduled.slice(0, 24).map((row) => (
                <Tooltip
                  key={row.id}
                  className="w-auto"
                  content={<GanttTooltipContent row={row} />}
                >
                  <Badge tone="gray">{row.label}</Badge>
                </Tooltip>
              ))}
              {model.unscheduled.length > 24 ? (
                <Badge tone="gray">
                  +{model.unscheduled.length - 24} more
                </Badge>
              ) : null}
            </div>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

function GanttRowView({
  row,
  style,
  todayLeft,
  timelineWidth,
  columns,
  colWidth,
}: {
  row: GanttRow;
  style: { left: string; width: string } | null;
  todayLeft: string | null;
  timelineWidth: number;
  columns: TimelineColumn[];
  colWidth: number;
}) {
  return (
    <>
      <div
        className={cn(
          'sticky left-0 z-10 flex items-center gap-2 border-b border-r border-slate-100 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950',
          row.kind === 'milestone' && 'bg-slate-50 dark:bg-slate-900/80',
        )}
      >
        <Tooltip content={<GanttTooltipContent row={row} />}>
          <span
            className={cn(
              'truncate text-sm',
              row.kind === 'milestone'
                ? 'font-semibold text-slate-900 dark:text-slate-100'
                : 'text-slate-700 dark:text-slate-200',
            )}
          >
            {row.label}
          </span>
        </Tooltip>
      </div>
      <div
        className="relative border-b border-slate-100 dark:border-slate-800"
        style={{ contain: 'layout paint', height: 44, width: timelineWidth }}
      >
        <div className="absolute inset-0 flex">
          {columns.map((column) => (
            <div
              key={column.key}
              className="h-full border-l border-slate-100 dark:border-slate-800/80"
              style={{ width: colWidth }}
            />
          ))}
        </div>
        {todayLeft ? (
          <div
            className="pointer-events-none absolute inset-y-0 z-[1] w-px bg-rose-500"
            style={{ left: todayLeft }}
          />
        ) : null}
        {style ? (
          row.kind === 'milestone' ? (
            <div
              className="absolute top-1/2 z-[2] h-4 w-4 -translate-x-1/2 -translate-y-1/2"
              style={{ left: style.left }}
            >
              <Tooltip
                content={<GanttTooltipContent row={row} />}
                className="h-full w-full"
              >
                <span
                  className={cn(
                    'block h-full w-full rotate-45 rounded-[2px] shadow-sm',
                    statusBarClass(row.status, 'milestone'),
                  )}
                />
              </Tooltip>
            </div>
          ) : (
            <div
              className={cn(
                'absolute top-1/2 z-[2] h-5 -translate-y-1/2 rounded-full px-2 text-[10px] font-medium leading-5 text-white shadow-sm',
                statusBarClass(row.status, 'task'),
              )}
              style={style}
            >
              <Tooltip
                content={<GanttTooltipContent row={row} />}
                className="h-full min-w-0"
              >
                <span className="block h-full w-full truncate">{row.label}</span>
              </Tooltip>
            </div>
          )
        ) : null}
      </div>
    </>
  );
}
