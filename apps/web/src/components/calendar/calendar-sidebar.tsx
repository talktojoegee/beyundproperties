'use client';

import type { CalendarEntryDto, HrPublicHolidayDto } from '@saas/types';
import {
  CALENDAR_ENTRY_CATEGORIES,
  CALENDAR_ENTRY_TYPES,
} from '@saas/constants';
import { Button, Checkbox, cn } from '@saas/ui';
import { ChevronDown, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import {
  addMonths,
  formatMonthYear,
  getCategoryDotClass,
  getHolidaysForDay,
  getMiniMonthDays,
  isSameDay,
  isSameMonth,
} from '../../lib/calendar-utils';

export type CalendarFilters = {
  types: Set<CalendarEntryDto['type']>;
  categories: Set<CalendarEntryDto['category']>;
  showPublicHolidays: boolean;
};

export function CalendarSidebar({
  month,
  selectedDate,
  entries,
  holidays = [],
  filters,
  onMonthChange,
  onSelectDate,
  onToggleType,
  onToggleCategory,
  onTogglePublicHolidays,
  onCreateEntry,
}: {
  month: Date;
  selectedDate: Date;
  entries: CalendarEntryDto[];
  holidays?: HrPublicHolidayDto[];
  filters: CalendarFilters;
  onMonthChange: (month: Date) => void;
  onSelectDate: (date: Date) => void;
  onToggleType: (type: CalendarEntryDto['type']) => void;
  onToggleCategory: (category: CalendarEntryDto['category']) => void;
  onTogglePublicHolidays: () => void;
  onCreateEntry: () => void;
}) {
  const [typesOpen, setTypesOpen] = useState(true);
  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const miniDays = getMiniMonthDays(month);
  const weekdayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <aside className="flex w-full shrink-0 flex-col gap-4 lg:w-72">
      <div className="glass-card rounded-3xl p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Team Calendar
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Events & reminders
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 w-8 shrink-0 rounded-xl p-0"
            onClick={onCreateEntry}
            aria-label="Create entry"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {formatMonthYear(month)}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onMonthChange(addMonths(month, -1))}
              className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onMonthChange(addMonths(month, 1))}
              className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400">
          {weekdayLabels.map((label, index) => (
            <span key={`${label}-${index}`}>{label}</span>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {miniDays.map((day) => {
            const inMonth = isSameMonth(day, month);
            const selected = isSameDay(day, selectedDate);
            const today = isSameDay(day, new Date());
            const hasEntries = entries.some(
              (entry) =>
                filters.types.has(entry.type) &&
                filters.categories.has(entry.category) &&
                new Date(entry.startAt) <=
                  new Date(
                    day.getFullYear(),
                    day.getMonth(),
                    day.getDate(),
                    23,
                    59,
                    59,
                  ) &&
                new Date(entry.endAt) >=
                  new Date(day.getFullYear(), day.getMonth(), day.getDate()),
            );
            const hasHoliday = getHolidaysForDay(holidays, day).length > 0;

            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => onSelectDate(day)}
                className={cn(
                  'relative flex h-8 w-full items-center justify-center rounded-full text-xs transition',
                  !inMonth && 'text-slate-300 dark:text-slate-600',
                  inMonth && 'text-slate-700 dark:text-slate-200',
                  selected &&
                    'bg-brand-600 font-semibold text-white shadow-md shadow-brand-500/30',
                  !selected &&
                    today &&
                    'font-semibold text-brand-600 ring-1 ring-brand-500/40',
                  !selected &&
                    !today &&
                    hasHoliday &&
                    'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
                  !selected &&
                    !today &&
                    !hasHoliday &&
                    'hover:bg-slate-100 dark:hover:bg-slate-800',
                )}
              >
                {day.getDate()}
                {(hasEntries || hasHoliday) && !selected ? (
                  <span
                    className={cn(
                      'absolute bottom-0.5 h-1 w-1 rounded-full',
                      hasHoliday ? 'bg-amber-500' : 'bg-brand-500',
                    )}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="glass-card rounded-3xl p-4">
        <button
          type="button"
          onClick={() => setTypesOpen((open) => !open)}
          className="flex w-full items-center justify-between text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          Entry types
          <ChevronDown
            className={cn(
              'h-4 w-4 text-slate-400 transition-transform',
              typesOpen && 'rotate-180',
            )}
          />
        </button>
        {typesOpen ? (
          <ul className="mt-3 space-y-2">
            {CALENDAR_ENTRY_TYPES.map((item) => (
              <li key={item.value}>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <Checkbox
                    checked={filters.types.has(item.value)}
                    onChange={() => onToggleType(item.value)}
                  />
                  {item.label}
                </label>
              </li>
            ))}
            <li>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <Checkbox
                  checked={filters.showPublicHolidays}
                  onChange={onTogglePublicHolidays}
                />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Public holidays
              </label>
            </li>
          </ul>
        ) : null}
      </div>

      <div className="glass-card rounded-3xl p-4">
        <button
          type="button"
          onClick={() => setCategoriesOpen((open) => !open)}
          className="flex w-full items-center justify-between text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          <span className="flex items-center gap-2">
            Categories
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {entries.length}
            </span>
          </span>
          <ChevronDown
            className={cn(
              'h-4 w-4 text-slate-400 transition-transform',
              categoriesOpen && 'rotate-180',
            )}
          />
        </button>
        {categoriesOpen ? (
          <ul className="mt-3 space-y-2">
            {CALENDAR_ENTRY_CATEGORIES.map((item) => (
              <li key={item.value}>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <Checkbox
                    checked={filters.categories.has(item.value)}
                    onChange={() => onToggleCategory(item.value)}
                  />
                  <span
                    className={cn(
                      'h-2.5 w-2.5 rounded-full',
                      getCategoryDotClass(item.value),
                    )}
                  />
                  {item.label}
                </label>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </aside>
  );
}
