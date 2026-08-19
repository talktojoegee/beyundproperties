import type { LeaveCalendarItemDto } from '@saas/types';
import {
  expandHolidayRangesToIsoDates,
} from './leave-working-days';

export function parseIsoDateUtc(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function toIsoDateLocal(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDateLocal(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function startOfWeek(date: Date) {
  const value = new Date(date);
  const day = value.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  value.setDate(value.getDate() + diff);
  value.setHours(0, 0, 0, 0);
  return value;
}

export function addDays(date: Date, days: number) {
  const value = new Date(date);
  value.setDate(value.getDate() + days);
  return value;
}

export function getWeekDays(weekStart: Date) {
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
}

export function formatWeekRange(weekStart: Date) {
  const weekEnd = addDays(weekStart, 6);
  const startLabel = weekStart.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const endLabel = weekEnd.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${startLabel} - ${endLabel}`;
}

export function diffDays(start: Date, end: Date) {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((end.getTime() - start.getTime()) / msPerDay);
}

export type LeaveCalendarPlacement = {
  item: LeaveCalendarItemDto;
  startCol: number;
  span: number;
  key: string;
};

export function isWeekend(date: Date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function expandHolidayIsoDates(
  holidays: { startDate: string; endDate: string }[],
): Set<string> {
  return expandHolidayRangesToIsoDates(
    holidays.map((holiday) => ({
      startDate: parseIsoDateUtc(holiday.startDate),
      endDate: parseIsoDateUtc(holiday.endDate),
    })),
  );
}

export function filterWorkingDays(days: Date[], holidayDates: Set<string>) {
  return days.filter((day) => {
    const iso = toIsoDateLocal(day);
    return !isWeekend(day) && !holidayDates.has(iso);
  });
}

export function overlapsWorkingDays(
  item: LeaveCalendarItemDto,
  workingDays: Date[],
) {
  return workingDays.some((day) => {
    const iso = toIsoDateLocal(day);
    return iso >= item.startDate && iso <= item.endDate;
  });
}

export function getLeavePlacementsOnWorkingDays(
  item: LeaveCalendarItemDto,
  workingDays: Date[],
): LeaveCalendarPlacement[] {
  const indices: number[] = [];

  for (let index = 0; index < workingDays.length; index += 1) {
    const iso = toIsoDateLocal(workingDays[index]);
    if (iso >= item.startDate && iso <= item.endDate) {
      indices.push(index);
    }
  }

  if (indices.length === 0) {
    return [];
  }

  const segments: LeaveCalendarPlacement[] = [];
  let segmentStart = indices[0];
  let segmentEnd = indices[0];

  for (let index = 1; index < indices.length; index += 1) {
    if (indices[index] === segmentEnd + 1) {
      segmentEnd = indices[index];
      continue;
    }

    segments.push({
      item,
      startCol: segmentStart + 1,
      span: segmentEnd - segmentStart + 1,
      key: `${item.id}-${segmentStart}`,
    });
    segmentStart = indices[index];
    segmentEnd = indices[index];
  }

  segments.push({
    item,
    startCol: segmentStart + 1,
    span: segmentEnd - segmentStart + 1,
    key: `${item.id}-${segmentStart}`,
  });

  return segments;
}

export function assignPlacementRows(placements: LeaveCalendarPlacement[]) {
  const sorted = [...placements].sort((a, b) => a.startCol - b.startCol);
  const rows: LeaveCalendarPlacement[][] = [];

  for (const placement of sorted) {
    let placed = false;

    for (const row of rows) {
      const hasOverlap = row.some((existing) =>
        placementColumnsOverlap(existing, placement),
      );

      if (!hasOverlap) {
        row.push(placement);
        placed = true;
        break;
      }
    }

    if (!placed) {
      rows.push([placement]);
    }
  }

  return rows;
}

function placementColumnsOverlap(
  a: Pick<LeaveCalendarPlacement, 'startCol' | 'span'>,
  b: Pick<LeaveCalendarPlacement, 'startCol' | 'span'>,
) {
  return a.startCol < b.startCol + b.span && b.startCol < a.startCol + a.span;
}

export function startOfMonth(date: Date) {
  const value = new Date(date.getFullYear(), date.getMonth(), 1);
  value.setHours(0, 0, 0, 0);
  return value;
}

export function endOfMonth(date: Date) {
  const value = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  value.setHours(0, 0, 0, 0);
  return value;
}

export function addMonths(date: Date, months: number) {
  const value = new Date(date);
  value.setMonth(value.getMonth() + months);
  return startOfMonth(value);
}

export function getMonthDays(monthStart: Date) {
  const end = endOfMonth(monthStart);
  const days: Date[] = [];
  let cursor = new Date(monthStart);

  while (cursor <= end) {
    days.push(new Date(cursor));
    cursor = addDays(cursor, 1);
  }

  return days;
}

export function formatMonthYear(date: Date) {
  return date.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

export function overlapsRange(
  item: LeaveCalendarItemDto,
  rangeStart: Date,
  rangeEnd: Date,
) {
  const from = toIsoDateLocal(rangeStart);
  const to = toIsoDateLocal(rangeEnd);
  return item.startDate <= to && item.endDate >= from;
}

export function overlapsWeek(
  item: LeaveCalendarItemDto,
  weekStart: Date,
  weekEnd: Date,
) {
  return overlapsRange(item, weekStart, weekEnd);
}

export function getMonthsForWeek(weekStart: Date) {
  const weekEnd = addDays(weekStart, 6);
  const months = new Map<string, { month: number; year: number }>();

  for (const date of [weekStart, weekEnd]) {
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    months.set(key, {
      month: date.getMonth() + 1,
      year: date.getFullYear(),
    });
  }

  return [...months.values()];
}

export function getLeavePlacement(
  item: LeaveCalendarItemDto,
  rangeStart: Date,
  rangeEnd: Date,
): LeaveCalendarPlacement | null {
  const from = toIsoDateLocal(rangeStart);
  const to = toIsoDateLocal(rangeEnd);

  if (item.endDate < from || item.startDate > to) {
    return null;
  }

  const visibleStart = item.startDate > from ? item.startDate : from;
  const visibleEnd = item.endDate < to ? item.endDate : to;
  const startOffset = diffDays(
    parseIsoDateLocal(from),
    parseIsoDateLocal(visibleStart),
  );
  const span =
    diffDays(parseIsoDateLocal(visibleStart), parseIsoDateLocal(visibleEnd)) + 1;

  return {
    item,
    startCol: startOffset + 1,
    span,
    key: item.id,
  };
}

export function groupLeavesByEmployee(items: LeaveCalendarItemDto[]) {
  const map = new Map<
    string,
    {
      employeeId: string;
      employeeName: string;
      departmentName: string | null;
      leaves: LeaveCalendarItemDto[];
    }
  >();

  for (const item of items) {
    const existing = map.get(item.employeeId) ?? {
      employeeId: item.employeeId,
      employeeName: item.employeeName,
      departmentName: item.departmentName,
      leaves: [],
    };
    existing.leaves.push(item);
    map.set(item.employeeId, existing);
  }

  return [...map.values()].sort((a, b) =>
    a.employeeName.localeCompare(b.employeeName),
  );
}

export function getLeaveTypeStyle(leaveType: string) {
  const value = leaveType.toLowerCase();

  if (value.includes('sick')) {
    return {
      emoji: '🤒',
      card: 'border-rose-300 bg-rose-50/90 text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-100',
      accent: 'border-rose-400',
    };
  }

  if (value.includes('annual') || value.includes('paid')) {
    return {
      emoji: '🌴',
      card: 'border-emerald-300 bg-emerald-50/90 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-100',
      accent: 'border-emerald-500',
    };
  }

  if (value.includes('casual')) {
    return {
      emoji: '🏖️',
      card: 'border-violet-300 bg-violet-50/90 text-violet-900 dark:border-violet-500/40 dark:bg-violet-950/40 dark:text-violet-100',
      accent: 'border-violet-400',
    };
  }

  if (value.includes('emergency')) {
    return {
      emoji: '⚠️',
      card: 'border-sky-300 bg-sky-50/90 text-sky-900 dark:border-sky-500/40 dark:bg-sky-950/40 dark:text-sky-100',
      accent: 'border-sky-400',
    };
  }

  if (value.includes('maternity')) {
    return {
      emoji: '👶',
      card: 'border-pink-300 bg-pink-50/90 text-pink-900 dark:border-pink-500/40 dark:bg-pink-950/40 dark:text-pink-100',
      accent: 'border-pink-400',
    };
  }

  if (value.includes('paternity')) {
    return {
      emoji: '👨‍👧',
      card: 'border-blue-300 bg-blue-50/90 text-blue-900 dark:border-blue-500/40 dark:bg-blue-950/40 dark:text-blue-100',
      accent: 'border-blue-400',
    };
  }

  return {
    emoji: '📅',
    card: 'border-amber-300 bg-amber-50/90 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100',
    accent: 'border-amber-400',
  };
}

export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}
