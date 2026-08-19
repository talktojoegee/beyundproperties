'use client';

import type { LeaveCalendarItemDto } from '@saas/types';
import { cn, formatDisplayDate, Tooltip } from '@saas/ui';
import { GripVertical, Info } from 'lucide-react';
import {
  assignPlacementRows,
  getInitials,
  getLeavePlacementsOnWorkingDays,
  getLeaveTypeStyle,
  groupLeavesByEmployee,
} from '../../lib/leave-calendar-utils';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_LABELS_SHORT = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export type LeaveCalendarViewMode = 'week' | 'month';

function EmployeeAvatar({ name }: { name: string }) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
      {getInitials(name)}
    </div>
  );
}

function buildLeaveTooltip(item: LeaveCalendarItemDto) {
  const lines = [
    item.employeeName,
    item.leaveType,
    `${formatDisplayDate(item.startDate)} – ${formatDisplayDate(item.endDate)}`,
    `${item.days} working day${item.days === 1 ? '' : 's'}`,
    item.status.charAt(0).toUpperCase() + item.status.slice(1),
  ];

  if (item.reason?.trim()) {
    lines.push(item.reason.trim());
  }

  return lines.join('\n');
}

function LeaveBlock({
  item,
  compact = false,
}: {
  item: LeaveCalendarItemDto;
  compact?: boolean;
}) {
  const style = getLeaveTypeStyle(item.leaveType);

  return (
    <Tooltip content={buildLeaveTooltip(item)}>
      <div
        className={cn(
          'h-full w-full cursor-default rounded-lg border border-l-4 text-left shadow-sm',
          compact ? 'min-h-[48px] px-1.5 py-1.5' : 'min-h-[58px] px-2.5 py-2',
          style.card,
          style.accent,
          item.status === 'pending' && 'border-dashed opacity-90',
        )}
      >
        <div
          className={cn(
            'flex items-center gap-1 font-semibold',
            compact ? 'text-[10px]' : 'text-xs',
          )}
        >
          <span aria-hidden>{style.emoji}</span>
          <span className="truncate">{item.leaveType}</span>
        </div>
        {!compact && item.reason?.trim() ? (
          <p className="mt-1 line-clamp-2 text-[11px] leading-snug opacity-80">
            Note: {item.reason.trim()}
          </p>
        ) : null}
      </div>
    </Tooltip>
  );
}

function toIsoDayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function getWeekdayIndex(date: Date) {
  const day = date.getDay();
  return day === 0 ? 6 : day - 1;
}

export function LeaveCalendarGrid({
  items,
  workingDays,
  viewMode = 'week',
  isLoading,
  excludedHolidayNames = [],
  emptyMessage = 'No leave scheduled for this period',
}: {
  items: LeaveCalendarItemDto[];
  workingDays: Date[];
  viewMode?: LeaveCalendarViewMode;
  isLoading?: boolean;
  excludedHolidayNames?: string[];
  emptyMessage?: string;
}) {
  const employees = groupLeavesByEmployee(items);
  const isMonthView = viewMode === 'month';
  const dayMinWidth = isMonthView ? 40 : 100;
  const gridTemplateColumns = `220px repeat(${workingDays.length}, minmax(${dayMinWidth}px, 1fr))`;
  const minTableWidth = 220 + workingDays.length * dayMinWidth;

  const excludedHolidaysTooltip =
    excludedHolidayNames.length > 0
      ? `Public holidays excluded:\n${excludedHolidayNames.join('\n')}`
      : 'Weekends and public holidays are excluded from this view.';

  if (isLoading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Loading calendar…
      </div>
    );
  }

  if (employees.length === 0 || workingDays.length === 0) {
    return (
      <div className="space-y-3">
        <CalendarLegend tooltip={excludedHolidaysTooltip} />
        <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          {workingDays.length === 0
            ? 'No working days in this period'
            : emptyMessage}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <CalendarLegend tooltip={excludedHolidaysTooltip} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <div style={{ minWidth: minTableWidth }}>
            <div
              className="grid border-b border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/40"
              style={{ gridTemplateColumns }}
            >
              <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Team member
              </div>
              {workingDays.map((day) => {
                const isToday = toIsoDayKey(day) === toIsoDayKey(new Date());
                const weekdayIndex = getWeekdayIndex(day);

                return (
                  <div
                    key={day.toISOString()}
                    className={cn(
                      'border-l border-slate-200 px-1 py-2 text-center dark:border-slate-800',
                      isToday && 'bg-brand-50/60 dark:bg-brand-950/20',
                    )}
                  >
                    <p
                      className={cn(
                        'font-semibold tabular-nums text-slate-900 dark:text-slate-100',
                        isMonthView ? 'text-sm' : 'text-lg',
                      )}
                    >
                      {day.getDate()}
                    </p>
                    <p className="text-[10px] font-medium text-slate-500">
                      {isMonthView
                        ? DAY_LABELS_SHORT[weekdayIndex]
                        : DAY_LABELS[weekdayIndex]}
                    </p>
                  </div>
                );
              })}
            </div>

            {employees.map((employee) => {
              const placements = employee.leaves.flatMap((leave) =>
                getLeavePlacementsOnWorkingDays(leave, workingDays),
              );

              if (placements.length === 0) {
                return null;
              }

              const placementRows = assignPlacementRows(placements);
              const rowHeight = Math.max(
                isMonthView ? 80 : 96,
                placementRows.length * (isMonthView ? 56 : 72) + 20,
              );

              return (
                <div
                  key={employee.employeeId}
                  className="grid border-b border-slate-100 last:border-b-0 dark:border-slate-800"
                  style={{ gridTemplateColumns, minHeight: rowHeight }}
                >
                  <div className="flex items-center gap-2 border-r border-slate-100 px-3 py-4 dark:border-slate-800">
                    <GripVertical className="h-4 w-4 shrink-0 text-slate-300" />
                    <EmployeeAvatar name={employee.employeeName} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {employee.employeeName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {employee.departmentName || 'No department'}
                      </p>
                    </div>
                  </div>

                  <div
                    className="relative"
                    style={{
                      gridColumn: `2 / span ${workingDays.length}`,
                      minHeight: rowHeight,
                    }}
                  >
                    <div
                      className="absolute inset-0 grid"
                      style={{
                        gridTemplateColumns: `repeat(${workingDays.length}, 1fr)`,
                      }}
                    >
                      {workingDays.map((day) => (
                        <div
                          key={`${employee.employeeId}-${day.toISOString()}`}
                          className="border-l border-slate-100 dark:border-slate-800"
                        />
                      ))}
                    </div>

                    <div
                      className="relative z-10 grid gap-1 p-1"
                      style={{
                        gridTemplateColumns: `repeat(${workingDays.length}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${placementRows.length}, minmax(${isMonthView ? 48 : 64}px, auto))`,
                      }}
                    >
                      {placementRows.flatMap((row, rowIndex) =>
                        row.map((placement) => (
                          <div
                            key={placement.key}
                            style={{
                              gridColumn: `${placement.startCol} / span ${placement.span}`,
                              gridRow: rowIndex + 1,
                            }}
                          >
                            <LeaveBlock
                              item={placement.item}
                              compact={isMonthView}
                            />
                          </div>
                        )),
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function CalendarLegend({ tooltip }: { tooltip: string }) {
  return (
    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
      <span>Working days only — weekends and public holidays excluded</span>
      <Tooltip content={tooltip}>
        <button
          type="button"
          className="inline-flex rounded-full p-0.5 text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200"
          aria-label="Calendar exclusions"
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </Tooltip>
    </div>
  );
}
