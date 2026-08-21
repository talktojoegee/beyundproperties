import type { CalendarEntryDto, HrPublicHolidayDto } from '@saas/types';
import {
  CALENDAR_ENTRY_CATEGORIES,
  getCalendarCategoryLabel,
  getCalendarEntryTypeLabel,
} from '@saas/constants';
import { formatDisplayDate } from '@saas/ui';

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function isSameDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function isSameMonth(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth()
  );
}

export function formatMonthYear(date: Date) {
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function toIsoDateLocal(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMonthGridDays(month: Date) {
  const first = startOfMonth(month);
  const startOffset = first.getDay();
  const gridStart = addDays(first, -startOffset);
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
}

export function getMiniMonthDays(month: Date) {
  const first = startOfMonth(month);
  const startOffset = first.getDay();
  const gridStart = addDays(first, -startOffset);
  return Array.from({ length: 35 }, (_, index) => addDays(gridStart, index));
}

export function getMonthRangeIso(month: Date) {
  const start = startOfMonth(month);
  const end = endOfMonth(month);
  return {
    from: new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate(),
    ).toISOString(),
    to: new Date(
      end.getFullYear(),
      end.getMonth(),
      end.getDate(),
      23,
      59,
      59,
      999,
    ).toISOString(),
  };
}

export function entryOverlapsDay(entry: CalendarEntryDto, day: Date) {
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const dayEnd = new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    23,
    59,
    59,
    999,
  );
  const start = new Date(entry.startAt);
  const end = new Date(entry.endAt);
  return start <= dayEnd && end >= dayStart;
}

export function getEntriesForDay(entries: CalendarEntryDto[], day: Date) {
  return entries
    .filter((entry) => entryOverlapsDay(entry, day))
    .sort(
      (left, right) =>
        new Date(left.startAt).getTime() - new Date(right.startAt).getTime(),
    );
}

export function getCategoryStyle(category: CalendarEntryDto['category']) {
  const meta = CALENDAR_ENTRY_CATEGORIES.find(
    (item) => item.value === category,
  );
  switch (meta?.color) {
    case 'rose':
      return 'bg-rose-500 text-white shadow-rose-500/20 hover:bg-rose-600';
    case 'brand':
      return 'bg-brand-600 text-white shadow-brand-500/20 hover:bg-brand-700';
    case 'sky':
      return 'bg-sky-500 text-white shadow-sky-500/20 hover:bg-sky-600';
    case 'amber':
      return 'bg-amber-500 text-white shadow-amber-500/20 hover:bg-amber-600';
    case 'violet':
      return 'bg-violet-500 text-white shadow-violet-500/20 hover:bg-violet-600';
    case 'teal':
      return 'bg-teal-500 text-white shadow-teal-500/20 hover:bg-teal-600';
    case 'indigo':
      return 'bg-indigo-500 text-white shadow-indigo-500/20 hover:bg-indigo-600';
    case 'cyan':
      return 'bg-cyan-500 text-white shadow-cyan-500/20 hover:bg-cyan-600';
    case 'emerald':
    default:
      return 'bg-emerald-500 text-white shadow-emerald-500/20 hover:bg-emerald-600';
  }
}

export function getCategoryDotClass(category: CalendarEntryDto['category']) {
  const meta = CALENDAR_ENTRY_CATEGORIES.find(
    (item) => item.value === category,
  );
  switch (meta?.color) {
    case 'rose':
      return 'bg-rose-500';
    case 'brand':
      return 'bg-brand-600';
    case 'sky':
      return 'bg-sky-500';
    case 'amber':
      return 'bg-amber-500';
    case 'violet':
      return 'bg-violet-500';
    case 'teal':
      return 'bg-teal-500';
    case 'indigo':
      return 'bg-indigo-500';
    case 'cyan':
      return 'bg-cyan-500';
    case 'emerald':
    default:
      return 'bg-emerald-500';
  }
}

export function formatEntryTime(entry: CalendarEntryDto) {
  if (entry.allDay) {
    return 'All day';
  }

  const start = new Date(entry.startAt);
  return start.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toDatetimeLocalValue(iso: string) {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function fromDatetimeLocalValue(value: string, allDay = false) {
  if (allDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00`).toISOString();
  }
  return new Date(value).toISOString();
}

export function fromDatetimeLocalEndValue(value: string, allDay = false) {
  if (allDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T23:59:59.999`).toISOString();
  }
  return new Date(value).toISOString();
}

export function defaultEventTimes(date: Date) {
  const start = new Date(date);
  start.setHours(9, 0, 0, 0);
  const end = new Date(date);
  end.setHours(10, 0, 0, 0);
  return { startAt: start.toISOString(), endAt: end.toISOString() };
}

export function shiftEntryToDay(entry: CalendarEntryDto, targetDay: Date) {
  const start = new Date(entry.startAt);
  const end = new Date(entry.endAt);
  const durationMs = Math.max(end.getTime() - start.getTime(), 0);

  if (entry.allDay) {
    const newStart = new Date(
      targetDay.getFullYear(),
      targetDay.getMonth(),
      targetDay.getDate(),
      0,
      0,
      0,
      0,
    );
    const newEnd = new Date(
      targetDay.getFullYear(),
      targetDay.getMonth(),
      targetDay.getDate(),
      23,
      59,
      59,
      999,
    );
    return { startAt: newStart.toISOString(), endAt: newEnd.toISOString() };
  }

  const newStart = new Date(
    targetDay.getFullYear(),
    targetDay.getMonth(),
    targetDay.getDate(),
    start.getHours(),
    start.getMinutes(),
    start.getSeconds(),
    start.getMilliseconds(),
  );
  const newEnd = new Date(newStart.getTime() + durationMs);
  return { startAt: newStart.toISOString(), endAt: newEnd.toISOString() };
}

export function buildEntryTooltip(entry: CalendarEntryDto) {
  const lines = [
    entry.title,
    getCalendarEntryTypeLabel(entry.type) ?? entry.type,
    getCalendarCategoryLabel(entry.category) ?? entry.category,
    entry.allDay
      ? `${formatDisplayDate(entry.startAt)} (all day)`
      : `${formatDisplayDate(entry.startAt)} ${formatEntryTime(entry)} – ${formatDisplayDate(entry.endAt)} ${new Date(entry.endAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`,
  ];

  if (entry.location?.trim()) {
    lines.push(`Location: ${entry.location.trim()}`);
  }

  if (entry.type === 'reminder' && entry.reminderMinutesBefore != null) {
    lines.push(
      entry.reminderMinutesBefore === 0
        ? 'Reminder: at time of event'
        : `Reminder: ${entry.reminderMinutesBefore} min before`,
    );
  }

  if (entry.description?.trim()) {
    lines.push(entry.description.trim());
  }

  return lines.join('\n');
}

export function holidayOverlapsDay(
  holiday: Pick<HrPublicHolidayDto, 'startDate' | 'endDate'>,
  day: Date,
) {
  const iso = toIsoDateLocal(day);
  return iso >= holiday.startDate && iso <= holiday.endDate;
}

export function getHolidaysForDay(holidays: HrPublicHolidayDto[], day: Date) {
  return holidays.filter((holiday) => holidayOverlapsDay(holiday, day));
}

export function getVisibleHolidayYears(month: Date) {
  const years = new Set<number>();
  for (const day of getMonthGridDays(month)) {
    years.add(day.getFullYear());
  }
  return [...years].sort((a, b) => a - b);
}

export const CALENDAR_ENTRY_DRAG_TYPE = 'application/x-calendar-entry-id';
