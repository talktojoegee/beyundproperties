'use client';

import {
  useHrDepartmentsAll,
  useLeaveCalendar,
  useLeaveTypes,
} from '@saas/hooks';
import { Button, Input, SearchableSelect } from '@saas/ui';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
} from 'lucide-react';
import { useQueries } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { LeaveAddonGate } from '../../../../components/leave/leave-addon-gate';
import {
  LeaveCalendarGrid,
  type LeaveCalendarViewMode,
} from '../../../../components/leave/leave-calendar-grid';
import {
  addDays,
  addMonths,
  expandHolidayIsoDates,
  filterWorkingDays,
  formatMonthYear,
  formatWeekRange,
  getMonthDays,
  getMonthsForWeek,
  getWeekDays,
  overlapsWeek,
  overlapsWorkingDays,
  startOfMonth,
  startOfWeek,
  toIsoDateLocal,
} from '../../../../lib/leave-calendar-utils';
import { getApiClient, useAuth } from '@saas/web-auth';
import type { LeaveCalendarItemDto } from '@saas/types';

function useLeaveCalendarForWeek(weekStart: Date, enabled = true) {
  const { accessToken, hydrated } = useAuth();
  const canFetch = enabled && hydrated && Boolean(accessToken);
  const weekEnd = addDays(weekStart, 6);
  const months = useMemo(() => getMonthsForWeek(weekStart), [weekStart]);

  const queries = useQueries({
    queries: months.map(({ month, year }) => ({
      queryKey: ['leave', 'calendar', { month, year }],
      queryFn: () =>
        getApiClient().get<LeaveCalendarItemDto[]>(
          `/leave/calendar?month=${month}&year=${year}`,
        ),
      enabled: canFetch,
    })),
  });

  const items = useMemo(() => {
    const byId = new Map<string, LeaveCalendarItemDto>();

    for (const query of queries) {
      for (const item of query.data ?? []) {
        byId.set(item.id, item);
      }
    }

    return [...byId.values()].filter((item) =>
      overlapsWeek(item, weekStart, weekEnd),
    );
  }, [queries, weekEnd, weekStart]);

  return {
    data: items,
    isLoading: queries.some((query) => query.isLoading),
  };
}

export default function LeaveCalendarPage() {
  const [viewMode, setViewMode] = useState<LeaveCalendarViewMode>('week');
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [monthStart, setMonthStart] = useState(() => startOfMonth(new Date()));
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [leaveType, setLeaveType] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const weekDays = useMemo(() => getWeekDays(weekStart), [weekStart]);
  const monthDays = useMemo(() => getMonthDays(monthStart), [monthStart]);
  const calendarDays = viewMode === 'week' ? weekDays : monthDays;

  const holidayYears = useMemo(() => {
    const years = new Set<number>();
    for (const day of calendarDays) {
      years.add(day.getFullYear());
    }
    return [...years];
  }, [calendarDays]);

  const { accessToken, hydrated } = useAuth();
  const canFetchHolidays = hydrated && Boolean(accessToken);

  const holidayQueries = useQueries({
    queries: holidayYears.map((year) => ({
      queryKey: ['leave', 'public-holidays', year],
      queryFn: () =>
        getApiClient().get<{ name: string; startDate: string; endDate: string }[]>(
          `/leave/public-holidays?year=${year}`,
        ),
      enabled: canFetchHolidays && holidayYears.length > 0,
    })),
  });

  const publicHolidays = useMemo(
    () => holidayQueries.flatMap((query) => query.data ?? []),
    [holidayQueries],
  );

  const holidayDates = useMemo(
    () => expandHolidayIsoDates(publicHolidays),
    [publicHolidays],
  );

  const workingDays = useMemo(
    () => filterWorkingDays(calendarDays, holidayDates),
    [calendarDays, holidayDates],
  );

  const excludedHolidayNames = useMemo(() => {
    const periodStart = toIsoDateLocal(calendarDays[0]);
    const periodEnd = toIsoDateLocal(calendarDays[calendarDays.length - 1]);
    const names = new Set<string>();

    for (const holiday of publicHolidays) {
      if (holiday.endDate < periodStart || holiday.startDate > periodEnd) {
        continue;
      }

      names.add(holiday.name);
    }

    return [...names].sort((a, b) => a.localeCompare(b));
  }, [calendarDays, publicHolidays]);

  const holidaysLoading = holidayQueries.some((query) => query.isLoading);

  const { data: weekItems, isLoading: weekLoading } = useLeaveCalendarForWeek(
    weekStart,
    viewMode === 'week',
  );
  const { data: monthItems, isLoading: monthLoading } = useLeaveCalendar(
    {
      month: monthStart.getMonth() + 1,
      year: monthStart.getFullYear(),
    },
    viewMode === 'month',
  );

  const items = viewMode === 'week' ? weekItems : monthItems;
  const isLoading =
    (viewMode === 'week' ? weekLoading : monthLoading) || holidaysLoading;

  const { data: leaveTypes } = useLeaveTypes(true);
  const { data: departments } = useHrDepartmentsAll(true);

  const departmentOptions = useMemo(
    () => [
      { value: '', label: 'All teams' },
      ...(departments ?? []).map((department) => ({
        value: department.id,
        label: department.name,
      })),
    ],
    [departments],
  );

  const leaveTypeOptions = useMemo(
    () => [
      { value: '', label: 'All leave types' },
      ...(leaveTypes ?? []).map((type) => ({
        value: type.name,
        label: type.name,
      })),
    ],
    [leaveTypes],
  );

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All statuses' },
      { value: 'approved', label: 'Approved' },
      { value: 'pending', label: 'Pending' },
    ],
    [],
  );

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return (items ?? []).filter((item) => {
      if (!overlapsWorkingDays(item, workingDays)) {
        return false;
      }
      if (query && !item.employeeName.toLowerCase().includes(query)) {
        return false;
      }
      if (leaveType && item.leaveType !== leaveType) {
        return false;
      }
      if (statusFilter && item.status !== statusFilter) {
        return false;
      }
      if (departmentId) {
        const department = departments?.find((entry) => entry.id === departmentId);
        if (department && item.departmentName !== department.name) {
          return false;
        }
      }
      return true;
    });
  }, [departmentId, departments, items, leaveType, search, statusFilter, workingDays]);

  const periodLabel =
    viewMode === 'week'
      ? formatWeekRange(weekStart)
      : formatMonthYear(monthStart);

  function shiftPeriod(delta: number) {
    if (viewMode === 'week') {
      setWeekStart((current) => addDays(current, delta * 7));
      return;
    }

    setMonthStart((current) => addMonths(current, delta));
  }

  function switchViewMode(nextMode: LeaveCalendarViewMode) {
    if (nextMode === viewMode) {
      return;
    }

    if (nextMode === 'month') {
      setMonthStart(startOfMonth(weekStart));
    } else {
      setWeekStart(startOfWeek(monthStart));
    }

    setViewMode(nextMode);
  }

  return (
    <LeaveAddonGate
      title="Leave calendar"
      description={
        viewMode === 'week'
          ? 'Weekly working-day view of pending and approved leave'
          : 'Monthly working-day view of all pending and approved leave'
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search employee"
              className="pl-9"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <Button
                type="button"
                variant={viewMode === 'week' ? 'primary' : 'ghost'}
                size="sm"
                className="h-8 px-3"
                onClick={() => switchViewMode('week')}
              >
                Week
              </Button>
              <Button
                type="button"
                variant={viewMode === 'month' ? 'primary' : 'ghost'}
                size="sm"
                className="h-8 px-3"
                onClick={() => switchViewMode('month')}
              >
                <CalendarDays className="mr-1.5 h-3.5 w-3.5" />
                Month
              </Button>
            </div>

            <div className="w-full min-w-[160px] sm:w-44">
              <SearchableSelect
                value={departmentId}
                onChange={setDepartmentId}
                options={departmentOptions}
                name="team"
                label="Team"
                placeholder="Team"
              />
            </div>
            <div className="w-full min-w-[160px] sm:w-48">
              <SearchableSelect
                value={leaveType}
                onChange={setLeaveType}
                options={leaveTypeOptions}
                name="leaveType"
                label="Leave type"
                placeholder="Leave type"
              />
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => shiftPeriod(-1)}
                aria-label={
                  viewMode === 'week' ? 'Previous week' : 'Previous month'
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[180px] text-center text-sm font-medium text-slate-700 dark:text-slate-200">
                {periodLabel}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => shiftPeriod(1)}
                aria-label={viewMode === 'week' ? 'Next week' : 'Next month'}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowFilters((current) => !current)}
            >
              <Filter className="mr-2 h-4 w-4" />
              Filters
            </Button>
          </div>
        </div>

        {showFilters ? (
          <div className="max-w-xs rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <SearchableSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
              name="status"
              label="Status"
              placeholder="Filter by status"
            />
          </div>
        ) : null}

        <LeaveCalendarGrid
          items={filteredItems}
          workingDays={workingDays}
          viewMode={viewMode}
          isLoading={isLoading}
          excludedHolidayNames={excludedHolidayNames}
          emptyMessage={
            viewMode === 'week'
              ? 'No leave scheduled for this week'
              : 'No leave scheduled for this month'
          }
        />
      </div>
    </LeaveAddonGate>
  );
}
