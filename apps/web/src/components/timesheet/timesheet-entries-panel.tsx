'use client';

import { useTimesheetEntries } from '@saas/hooks';
import type { TimesheetEntryDto } from '@saas/types';
import { Button, Card, CardBody, Tooltip, cn } from '@saas/ui';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  PenLine,
  Table2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatClockRange, formatMinutes } from './timesheet-utils';

type EntriesView = 'table' | 'calendar';

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatLongDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function buildMonthCells(month: Date) {
  const first = startOfMonth(month);
  const last = endOfMonth(month);
  const startOffset = (first.getDay() + 6) % 7; // Monday-first
  const cells: Array<{ date: Date | null; iso: string | null }> = [];

  for (let i = 0; i < startOffset; i += 1) {
    cells.push({ date: null, iso: null });
  }
  for (let day = 1; day <= last.getDate(); day += 1) {
    const date = new Date(month.getFullYear(), month.getMonth(), day);
    cells.push({ date, iso: toIsoDate(date) });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ date: null, iso: null });
  }
  return cells;
}

function EntryTooltipContent({
  entry,
  dayLabel,
}: {
  entry: TimesheetEntryDto;
  dayLabel?: string;
}) {
  const isManual = entry.source === 'manual';
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'inline-flex h-6 w-6 items-center justify-center rounded-lg',
            isManual
              ? 'bg-amber-400/20 text-amber-200'
              : 'bg-sky-400/20 text-sky-200',
          )}
        >
          {isManual ? (
            <PenLine className="h-3.5 w-3.5" />
          ) : (
            <Clock3 className="h-3.5 w-3.5" />
          )}
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
            {isManual ? 'Manual entry' : 'Clock session'}
          </p>
          {dayLabel ? (
            <p className="text-[11px] text-white/50">{dayLabel}</p>
          ) : null}
        </div>
      </div>
      <div className="space-y-1 text-[12px]">
        <p>
          <span className="text-white/55">Time </span>
          <span className="font-medium text-white">
            {formatClockRange(entry.startAt, entry.endAt)}
          </span>
        </p>
        <p>
          <span className="text-white/55">Duration </span>
          <span className="font-medium text-white">
            {formatMinutes(entry.workedMinutes)}
          </span>
        </p>
        {entry.breakMinutes > 0 ? (
          <p>
            <span className="text-white/55">Break </span>
            <span className="font-medium text-white">
              {formatMinutes(entry.breakMinutes)}
            </span>
          </p>
        ) : null}
        <p>
          <span className="text-white/55">Status </span>
          <span className="font-medium capitalize text-white">
            {entry.status}
          </span>
        </p>
        {entry.note ? (
          <p className="border-t border-white/10 pt-1.5 text-white/80">
            {entry.note}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function DaySummaryTooltip({
  iso,
  entries,
  totalMinutes,
}: {
  iso: string;
  entries: TimesheetEntryDto[];
  totalMinutes: number;
}) {
  const clockCount = entries.filter((item) => item.source === 'clock').length;
  const manualCount = entries.filter((item) => item.source === 'manual').length;

  return (
    <div className="space-y-2">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
          Day total
        </p>
        <p className="text-sm font-semibold text-white">
          {formatLongDate(iso)}
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-white/5 px-2 py-1.5">
          <p className="text-[10px] text-white/50">Worked</p>
          <p className="text-xs font-semibold text-white">
            {formatMinutes(totalMinutes)}
          </p>
        </div>
        <div className="rounded-lg bg-white/5 px-2 py-1.5">
          <p className="text-[10px] text-white/50">Clock</p>
          <p className="text-xs font-semibold text-white">{clockCount}</p>
        </div>
        <div className="rounded-lg bg-white/5 px-2 py-1.5">
          <p className="text-[10px] text-white/50">Manual</p>
          <p className="text-xs font-semibold text-white">{manualCount}</p>
        </div>
      </div>
      <div className="space-y-1.5 border-t border-white/10 pt-2">
        {entries.map((entry) => (
          <div
            key={`${entry.source}-${entry.id}`}
            className="flex items-start justify-between gap-3 text-[11px]"
          >
            <div className="min-w-0">
              <p className="font-medium capitalize text-white">
                {entry.source}
              </p>
              <p className="truncate text-white/60">
                {formatClockRange(entry.startAt, entry.endAt)}
              </p>
            </div>
            <p className="shrink-0 font-medium text-white/85">
              {formatMinutes(entry.workedMinutes)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function EntryChip({
  entry,
  dayLabel,
}: {
  entry: TimesheetEntryDto;
  dayLabel: string;
}) {
  const isManual = entry.source === 'manual';
  return (
    <Tooltip
      content={<EntryTooltipContent entry={entry} dayLabel={dayLabel} />}
    >
      <button
        type="button"
        className={cn(
          'group flex w-full items-start gap-1.5 rounded-lg border px-1.5 py-1 text-left transition',
          'hover:-translate-y-px hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/40',
          isManual
            ? 'border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50 text-amber-900 dark:border-amber-500/25 dark:from-amber-500/15 dark:to-orange-500/10 dark:text-amber-100'
            : 'border-sky-200/80 bg-gradient-to-br from-sky-50 to-cyan-50 text-sky-900 dark:border-sky-500/25 dark:from-sky-500/15 dark:to-cyan-500/10 dark:text-sky-100',
        )}
      >
        <span
          className={cn(
            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md',
            isManual
              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-200'
              : 'bg-sky-500/15 text-sky-700 dark:text-sky-200',
          )}
        >
          {isManual ? (
            <PenLine className="h-2.5 w-2.5" />
          ) : (
            <Clock3 className="h-2.5 w-2.5" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[10px] font-semibold capitalize leading-tight">
            {entry.source}
          </span>
          <span className="block truncate text-[10px] leading-tight opacity-75">
            {formatClockRange(entry.startAt, entry.endAt)}
          </span>
        </span>
        <span className="shrink-0 text-[10px] font-semibold opacity-70">
          {formatMinutes(entry.workedMinutes)}
        </span>
      </button>
    </Tooltip>
  );
}

function EntriesTable({ items }: { items: TimesheetEntryDto[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500 dark:bg-white/[0.03]">
          <tr>
            <th className="px-3 py-3 font-medium">Date</th>
            <th className="px-3 py-3 font-medium">Source</th>
            <th className="px-3 py-3 font-medium">Range</th>
            <th className="px-3 py-3 font-medium">Duration</th>
            <th className="px-3 py-3 font-medium">Note</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={`${item.source}-${item.id}`}
              className="border-t border-slate-100 transition hover:bg-slate-50/70 dark:border-white/10 dark:hover:bg-white/[0.03]"
            >
              <td className="px-3 py-3 font-medium text-slate-800 dark:text-slate-100">
                {item.workDate}
              </td>
              <td className="px-3 py-3">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                    item.source === 'manual'
                      ? 'bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200'
                      : 'bg-sky-50 text-sky-800 dark:bg-sky-500/10 dark:text-sky-200',
                  )}
                >
                  {item.source === 'manual' ? (
                    <PenLine className="h-3 w-3" />
                  ) : (
                    <Clock3 className="h-3 w-3" />
                  )}
                  <span className="capitalize">{item.source}</span>
                </span>
              </td>
              <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                {formatClockRange(item.startAt, item.endAt)}
              </td>
              <td className="px-3 py-3 font-medium text-slate-800 dark:text-slate-100">
                {formatMinutes(item.workedMinutes)}
              </td>
              <td className="px-3 py-3 text-slate-500">{item.note || '—'}</td>
            </tr>
          ))}
          {items.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-3 py-10 text-center text-slate-500">
                No time entries yet.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}

function EntriesCalendar({
  month,
  items,
  onPrev,
  onNext,
  onToday,
}: {
  month: Date;
  items: TimesheetEntryDto[];
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}) {
  const cells = useMemo(() => buildMonthCells(month), [month]);
  const byDay = useMemo(() => {
    const map = new Map<string, TimesheetEntryDto[]>();
    for (const item of items) {
      const list = map.get(item.workDate) ?? [];
      list.push(item);
      map.set(item.workDate, list);
    }
    return map;
  }, [items]);

  const monthLabel = month.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
  const todayIso = toIsoDate(new Date());
  const monthTotal = items.reduce((sum, item) => sum + item.workedMinutes, 0);
  const activeDays = byDay.size;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-brand-50/40 p-4 dark:border-white/10 dark:from-slate-900 dark:via-slate-900 dark:to-brand-950/30">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Monthly overview
          </p>
          <h3 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {monthLabel}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {activeDays} active day{activeDays === 1 ? '' : 's'} ·{' '}
            {formatMinutes(monthTotal)} logged
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={onPrev}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={onToday}>
            Today
          </Button>
          <Button variant="outline" onClick={onNext} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 font-medium text-sky-800 dark:bg-sky-500/10 dark:text-sky-200">
          <Clock3 className="h-3.5 w-3.5" />
          Clock
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
          <PenLine className="h-3.5 w-3.5" />
          Manual
        </span>
        <span className="text-slate-400">
          Hover a chip or day total for details
        </span>
      </div>

      <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label) => (
          <div key={label} className="px-1 py-1">
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {cells.map((cell, index) => {
          if (!cell.iso || !cell.date) {
            return (
              <div
                key={`empty-${index}`}
                className="min-h-[128px] rounded-2xl border border-dashed border-slate-200/70 bg-slate-50/50 dark:border-white/5 dark:bg-white/[0.015]"
              />
            );
          }

          const dayEntries = byDay.get(cell.iso) ?? [];
          const totalMinutes = dayEntries.reduce(
            (sum, entry) => sum + entry.workedMinutes,
            0,
          );
          const isToday = cell.iso === todayIso;
          const isWeekend =
            cell.date.getDay() === 0 || cell.date.getDay() === 6;
          const visible = dayEntries.slice(0, 2);
          const overflow = dayEntries.slice(2);
          const dayLabel = formatLongDate(cell.iso);

          return (
            <div
              key={cell.iso}
              className={cn(
                'group/day relative min-h-[128px] overflow-hidden rounded-2xl border p-2 text-left transition duration-200',
                'hover:shadow-md hover:shadow-slate-200/60 dark:hover:shadow-black/30',
                isToday
                  ? 'border-brand-400/70 bg-gradient-to-br from-brand-50 via-white to-rose-50/40 ring-1 ring-brand-300/50 dark:border-brand-500/40 dark:from-brand-950/40 dark:via-slate-900 dark:to-rose-950/20 dark:ring-brand-500/20'
                  : isWeekend
                    ? 'border-slate-200/80 bg-slate-50/80 dark:border-white/10 dark:bg-white/[0.025]'
                    : 'border-slate-200/90 bg-white dark:border-white/10 dark:bg-slate-900/50',
                dayEntries.length > 0 && !isToday
                  ? 'hover:border-slate-300 dark:hover:border-white/20'
                  : null,
              )}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold',
                    isToday
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30'
                      : 'text-slate-700 dark:text-slate-200',
                  )}
                >
                  {cell.date.getDate()}
                </span>
                {totalMinutes > 0 ? (
                  <Tooltip
                    content={
                      <DaySummaryTooltip
                        iso={cell.iso}
                        entries={dayEntries}
                        totalMinutes={totalMinutes}
                      />
                    }
                  >
                    <button
                      type="button"
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold transition',
                        'bg-slate-900/90 text-white hover:bg-slate-800 dark:bg-white/15 dark:hover:bg-white/25',
                      )}
                    >
                      {formatMinutes(totalMinutes)}
                    </button>
                  </Tooltip>
                ) : (
                  <span className="text-[10px] text-slate-300 dark:text-slate-600">
                    —
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {visible.map((entry) => (
                  <EntryChip
                    key={`${entry.source}-${entry.id}`}
                    entry={entry}
                    dayLabel={dayLabel}
                  />
                ))}
                {overflow.length > 0 ? (
                  <Tooltip
                    content={
                      <DaySummaryTooltip
                        iso={cell.iso}
                        entries={dayEntries}
                        totalMinutes={totalMinutes}
                      />
                    }
                  >
                    <button
                      type="button"
                      className="w-full rounded-lg border border-dashed border-slate-300/80 bg-white/70 px-1.5 py-1 text-[10px] font-medium text-slate-600 transition hover:border-slate-400 hover:bg-white dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                    >
                      +{overflow.length} more
                    </button>
                  </Tooltip>
                ) : null}
                {dayEntries.length === 0 ? (
                  <p className="pt-4 text-center text-[10px] text-slate-300 dark:text-slate-600">
                    No activity
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TimesheetEntriesPanel() {
  const [view, setView] = useState<EntriesView>('table');
  const [month, setMonth] = useState(() => startOfMonth(new Date()));

  const range = useMemo(() => {
    if (view === 'calendar') {
      return {
        from: toIsoDate(startOfMonth(month)),
        to: toIsoDate(endOfMonth(month)),
      };
    }
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 13);
    return { from: toIsoDate(start), to: toIsoDate(end) };
  }, [view, month]);

  const entries = useTimesheetEntries({
    from: range.from,
    to: range.to,
    pageSize: 200,
  });
  const items = entries.data?.items ?? [];

  return (
    <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-white/10">
      <CardBody className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Time entries
            </h3>
            <p className="text-sm text-slate-500">
              {view === 'table'
                ? 'Clock punches and manual adjustments for the last two weeks.'
                : 'Browse worked time by day — hover chips for full session details.'}
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Time entries view"
            className="inline-flex rounded-xl bg-slate-100/90 p-1 ring-1 ring-slate-200/70 dark:bg-white/10 dark:ring-white/10"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === 'table'}
              onClick={() => setView('table')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition',
                view === 'table'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
              )}
            >
              <Table2 className="h-4 w-4" />
              Table
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'calendar'}
              onClick={() => setView('calendar')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition',
                view === 'calendar'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
              )}
            >
              <CalendarDays className="h-4 w-4" />
              Calendar
            </button>
          </div>
        </div>

        {entries.isLoading ? (
          <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
            <p className="text-sm text-slate-500">Loading time entries…</p>
          </div>
        ) : view === 'table' ? (
          <EntriesTable items={items} />
        ) : (
          <EntriesCalendar
            month={month}
            items={items}
            onPrev={() =>
              setMonth(
                (current) =>
                  new Date(current.getFullYear(), current.getMonth() - 1, 1),
              )
            }
            onNext={() =>
              setMonth(
                (current) =>
                  new Date(current.getFullYear(), current.getMonth() + 1, 1),
              )
            }
            onToday={() => setMonth(startOfMonth(new Date()))}
          />
        )}
      </CardBody>
    </Card>
  );
}
