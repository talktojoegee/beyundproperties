'use client';

import type { CalendarEntryDto, HrPublicHolidayDto } from '@saas/types';
import {
  useCalendarEntries,
  useCalendarPublicHolidays,
  useUpdateCalendarEntry,
} from '@saas/hooks';
import { Button } from '@saas/ui';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CALENDAR_ENTRY_CATEGORIES,
  CALENDAR_ENTRY_TYPES,
} from '@saas/constants';
import {
  getMonthRangeIso,
  getVisibleHolidayYears,
  shiftEntryToDay,
  startOfMonth,
} from '../../lib/calendar-utils';
import { CalendarEntryDialog } from './calendar-entry-dialog';
import { CalendarMonthView } from './calendar-month-view';
import { CalendarSidebar, type CalendarFilters } from './calendar-sidebar';

const defaultFilters: CalendarFilters = {
  types: new Set(CALENDAR_ENTRY_TYPES.map((item) => item.value)),
  categories: new Set(CALENDAR_ENTRY_CATEGORIES.map((item) => item.value)),
  showPublicHolidays: true,
};

function useCalendarHolidaysForMonth(month: Date) {
  const years = useMemo(() => getVisibleHolidayYears(month), [month]);
  const primaryYear = years[0] ?? month.getFullYear();
  const secondaryYear = years[1];

  const primary = useCalendarPublicHolidays(primaryYear);
  const secondary = useCalendarPublicHolidays(
    secondaryYear ?? primaryYear,
    Boolean(secondaryYear),
  );

  const holidays = useMemo(() => {
    const byId = new Map<string, HrPublicHolidayDto>();
    for (const holiday of [
      ...(primary.data ?? []),
      ...(secondary.data ?? []),
    ]) {
      byId.set(holiday.id, holiday);
    }
    return [...byId.values()];
  }, [primary.data, secondary.data]);

  return {
    holidays,
    isLoading:
      primary.isLoading || (Boolean(secondaryYear) && secondary.isLoading),
  };
}

export function CalendarApp() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<CalendarFilters>(defaultFilters);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<CalendarEntryDto | null>(
    null,
  );
  const [createDate, setCreateDate] = useState<Date | null>(null);

  const range = useMemo(() => getMonthRangeIso(month), [month]);
  const { data: entries = [], isLoading } = useCalendarEntries(range);
  const { holidays, isLoading: holidaysLoading } =
    useCalendarHolidaysForMonth(month);
  const updateEntry = useUpdateCalendarEntry();

  const visibleEntries = useMemo(
    () =>
      entries.filter(
        (entry) =>
          filters.types.has(entry.type) &&
          filters.categories.has(entry.category),
      ),
    [entries, filters],
  );

  const visibleHolidays = useMemo(
    () => (filters.showPublicHolidays ? holidays : []),
    [filters.showPublicHolidays, holidays],
  );

  function openCreateDialog(date?: Date) {
    setEditingEntry(null);
    setCreateDate(date ?? selectedDate);
    setDialogOpen(true);
  }

  function openEditDialog(entry: CalendarEntryDto) {
    setEditingEntry(entry);
    setCreateDate(null);
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditingEntry(null);
    setCreateDate(null);
  }

  function toggleType(type: CalendarEntryDto['type']) {
    setFilters((current) => {
      const next = new Set(current.types);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return { ...current, types: next };
    });
  }

  function toggleCategory(category: CalendarEntryDto['category']) {
    setFilters((current) => {
      const next = new Set(current.categories);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return { ...current, categories: next };
    });
  }

  function togglePublicHolidays() {
    setFilters((current) => ({
      ...current,
      showPublicHolidays: !current.showPublicHolidays,
    }));
  }

  function goToToday() {
    const today = new Date();
    setMonth(startOfMonth(today));
    setSelectedDate(today);
  }

  function handleSelectDate(date: Date) {
    setSelectedDate(date);
    if (
      date.getMonth() !== month.getMonth() ||
      date.getFullYear() !== month.getFullYear()
    ) {
      setMonth(startOfMonth(date));
    }
  }

  async function handleMoveEntry(entry: CalendarEntryDto, targetDay: Date) {
    const { startAt, endAt } = shiftEntryToDay(entry, targetDay);
    await updateEntry.mutateAsync({
      id: entry.id,
      input: { startAt, endAt },
    });
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Plan events, set reminders, and keep your team aligned.
          </p>
        </div>
        <Button type="button" onClick={() => openCreateDialog()}>
          <Plus className="mr-2 h-4 w-4" />
          New entry
        </Button>
      </div>

      <div className="flex flex-col gap-4 xl:flex-row">
        <CalendarSidebar
          month={month}
          selectedDate={selectedDate}
          entries={visibleEntries}
          holidays={visibleHolidays}
          filters={filters}
          onMonthChange={setMonth}
          onSelectDate={handleSelectDate}
          onToggleType={toggleType}
          onToggleCategory={toggleCategory}
          onTogglePublicHolidays={togglePublicHolidays}
          onCreateEntry={() => openCreateDialog()}
        />

        <CalendarMonthView
          month={month}
          selectedDate={selectedDate}
          entries={visibleEntries}
          holidays={visibleHolidays}
          search={search}
          isLoading={isLoading || holidaysLoading}
          onMonthChange={setMonth}
          onSelectDate={handleSelectDate}
          onSelectEntry={openEditDialog}
          onSearchChange={setSearch}
          onToday={goToToday}
          onCreateEntry={(date) => openCreateDialog(date)}
          onMoveEntry={(entry, day) => void handleMoveEntry(entry, day)}
        />
      </div>

      <CalendarEntryDialog
        open={dialogOpen}
        onClose={closeDialog}
        entry={editingEntry}
        defaultDate={createDate ?? selectedDate}
      />
    </>
  );
}
