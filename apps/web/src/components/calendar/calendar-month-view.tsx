'use client';

import type { CalendarEntryDto, HrPublicHolidayDto } from '@saas/types';
import { Button, cn, Tooltip } from '@saas/ui';
import { Bell, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  addMonths,
  buildEntryTooltip,
  CALENDAR_ENTRY_DRAG_TYPE,
  formatEntryTime,
  formatMonthYear,
  getCategoryStyle,
  getEntriesForDay,
  getHolidaysForDay,
  getMonthGridDays,
  isSameDay,
  isSameMonth,
  toIsoDateLocal,
} from '../../lib/calendar-utils';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function CalendarEventBlock({
  entry,
  isDragging,
  onSelect,
  onDragStart,
  onDragEnd,
}: {
  entry: CalendarEntryDto;
  isDragging: boolean;
  onSelect: (entry: CalendarEntryDto) => void;
  onDragStart: (entry: CalendarEntryDto) => void;
  onDragEnd: () => void;
}) {
  const didDragRef = useRef(false);

  return (
    <Tooltip content={buildEntryTooltip(entry)}>
      <button
        type="button"
        draggable
        onDragStart={(event) => {
          didDragRef.current = true;
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData(CALENDAR_ENTRY_DRAG_TYPE, entry.id);
          onDragStart(entry);
        }}
        onDragEnd={() => {
          onDragEnd();
          window.setTimeout(() => {
            didDragRef.current = false;
          }, 0);
        }}
        onClick={(event) => {
          event.stopPropagation();
          if (didDragRef.current) {
            return;
          }
          onSelect(entry);
        }}
        className={cn(
          'group flex w-full cursor-grab items-center gap-1 rounded-lg px-2 py-1 text-left text-[11px] font-medium shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing',
          getCategoryStyle(entry.category),
          isDragging && 'opacity-40',
        )}
      >
        {entry.type === 'reminder' ? (
          <Bell className="h-3 w-3 shrink-0 opacity-90" aria-hidden />
        ) : null}
        <span className="truncate">
          {!entry.allDay ? `${formatEntryTime(entry)} · ` : ''}
          {entry.title}
        </span>
      </button>
    </Tooltip>
  );
}

function CalendarHolidayBlock({ holiday }: { holiday: HrPublicHolidayDto }) {
  const rangeLabel =
    holiday.startDate === holiday.endDate
      ? holiday.startDate
      : `${holiday.startDate} – ${holiday.endDate}`;

  return (
    <Tooltip content={`Public holiday\n${holiday.name}\n${rangeLabel}`}>
      <div
        className="flex w-full items-center rounded-lg border border-amber-200/80 bg-amber-50 px-2 py-1 text-left text-[11px] font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="truncate">{holiday.name}</span>
      </div>
    </Tooltip>
  );
}

export function CalendarMonthView({
  month,
  selectedDate,
  entries,
  holidays = [],
  search,
  isLoading,
  onMonthChange,
  onSelectDate,
  onSelectEntry,
  onSearchChange,
  onToday,
  onCreateEntry,
  onMoveEntry,
}: {
  month: Date;
  selectedDate: Date;
  entries: CalendarEntryDto[];
  holidays?: HrPublicHolidayDto[];
  search: string;
  isLoading?: boolean;
  onMonthChange: (month: Date) => void;
  onSelectDate: (date: Date) => void;
  onSelectEntry: (entry: CalendarEntryDto) => void;
  onSearchChange: (value: string) => void;
  onToday: () => void;
  onCreateEntry: (date: Date) => void;
  onMoveEntry: (entry: CalendarEntryDto, targetDay: Date) => void;
}) {
  const [draggingEntryId, setDraggingEntryId] = useState<string | null>(null);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);

  const gridDays = getMonthGridDays(month);
  const normalizedSearch = search.trim().toLowerCase();
  const filteredEntries = normalizedSearch
    ? entries.filter((entry) => {
        const haystack = [
          entry.title,
          entry.description ?? '',
          entry.location ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedSearch);
      })
    : entries;

  const filteredHolidays = normalizedSearch
    ? holidays.filter((holiday) =>
        holiday.name.toLowerCase().includes(normalizedSearch),
      )
    : holidays;

  function handleDrop(day: Date, event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setDropTargetKey(null);

    const entryId = event.dataTransfer.getData(CALENDAR_ENTRY_DRAG_TYPE);
    if (!entryId) {
      return;
    }

    const entry = filteredEntries.find((item) => item.id === entryId);
    if (!entry) {
      return;
    }

    if (isSameDay(new Date(entry.startAt), day)) {
      setDraggingEntryId(null);
      return;
    }

    onMoveEntry(entry, day);
    setDraggingEntryId(null);
  }

  const monthHolidayCount = filteredHolidays.filter((holiday) => {
    const monthStart = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-01`;
    const lastDay = new Date(
      month.getFullYear(),
      month.getMonth() + 1,
      0,
    ).getDate();
    const monthEnd = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return holiday.endDate >= monthStart && holiday.startDate <= monthEnd;
  }).length;

  return (
    <section className="min-w-0 flex-1">
      <div className="glass-card rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {formatMonthYear(month)}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {filteredEntries.length} entr
              {filteredEntries.length === 1 ? 'y' : 'ies'}
              {monthHolidayCount > 0
                ? ` · ${monthHolidayCount} public holiday${monthHolidayCount === 1 ? '' : 's'}`
                : ''}{' '}
              this month · drag to reschedule
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onToday}>
              Today
            </Button>
            <div className="flex items-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => onMonthChange(addMonths(month, -1))}
                className="rounded-l-xl p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onMonthChange(addMonths(month, 1))}
                className="rounded-r-xl p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Search events…"
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none ring-brand-500/20 transition focus:border-brand-500 focus:ring-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 border-b border-slate-200/80 dark:border-slate-800">
          {WEEKDAY_LABELS.map((label) => (
            <div
              key={label}
              className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-400"
            >
              {label}
            </div>
          ))}
        </div>

        {isLoading ? (
          <div className="flex min-h-[480px] items-center justify-center text-sm text-slate-500">
            Loading calendar…
          </div>
        ) : (
          <div className="grid grid-cols-7">
            {gridDays.map((day) => {
              const dayKey = toIsoDateLocal(day);
              const inMonth = isSameMonth(day, month);
              const selected = isSameDay(day, selectedDate);
              const today = isSameDay(day, new Date());
              const dayHolidays = getHolidaysForDay(filteredHolidays, day);
              const dayEntries = getEntriesForDay(filteredEntries, day);
              const visibleSlots = [
                ...dayHolidays.map((holiday) => ({
                  kind: 'holiday' as const,
                  holiday,
                })),
                ...dayEntries.map((entry) => ({
                  kind: 'entry' as const,
                  entry,
                })),
              ].slice(0, 3);
              const overflow =
                dayHolidays.length + dayEntries.length - visibleSlots.length;
              const isDropTarget = dropTargetKey === dayKey;

              return (
                <div
                  key={day.toISOString()}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectDate(day)}
                  onDoubleClick={() => onCreateEntry(day)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelectDate(day);
                    }
                  }}
                  onDragOver={(event) => {
                    if (
                      !event.dataTransfer.types.includes(
                        CALENDAR_ENTRY_DRAG_TYPE,
                      )
                    ) {
                      return;
                    }
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                    setDropTargetKey(dayKey);
                  }}
                  onDragLeave={() => {
                    setDropTargetKey((current) =>
                      current === dayKey ? null : current,
                    );
                  }}
                  onDrop={(event) => handleDrop(day, event)}
                  className={cn(
                    'min-h-[120px] border-b border-r border-slate-200/70 p-2 text-left transition dark:border-slate-800',
                    !inMonth && 'bg-slate-50/70 dark:bg-slate-900/40',
                    selected && 'bg-brand-50/60 dark:bg-brand-950/20',
                    !selected &&
                      dayHolidays.length > 0 &&
                      inMonth &&
                      'bg-amber-50/40 dark:bg-amber-950/10',
                    !selected &&
                      'hover:bg-slate-50/80 dark:hover:bg-slate-900/60',
                    isDropTarget &&
                      'bg-brand-100/70 ring-2 ring-inset ring-brand-400 dark:bg-brand-950/40',
                  )}
                >
                  <div className="mb-2 flex items-center justify-end">
                    <span
                      className={cn(
                        'inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-xs font-medium',
                        !inMonth && 'text-slate-300 dark:text-slate-600',
                        inMonth && 'text-slate-700 dark:text-slate-200',
                        today &&
                          'bg-brand-600 font-semibold text-white shadow-md shadow-brand-500/30',
                      )}
                    >
                      {day.getDate()}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {visibleSlots.map((slot) =>
                      slot.kind === 'holiday' ? (
                        <CalendarHolidayBlock
                          key={`holiday-${slot.holiday.id}`}
                          holiday={slot.holiday}
                        />
                      ) : (
                        <CalendarEventBlock
                          key={slot.entry.id}
                          entry={slot.entry}
                          isDragging={draggingEntryId === slot.entry.id}
                          onSelect={onSelectEntry}
                          onDragStart={(item) => setDraggingEntryId(item.id)}
                          onDragEnd={() => setDraggingEntryId(null)}
                        />
                      ),
                    )}
                    {overflow > 0 ? (
                      <p className="px-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        +{overflow} more
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
