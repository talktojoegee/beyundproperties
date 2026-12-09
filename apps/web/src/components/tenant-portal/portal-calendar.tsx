'use client';

import { useTenantPortalCalendar } from '../../lib/tenant-portal';
import type {
  TenantPortalCalendarEventDto,
  TenantPortalCalendarKindDto,
} from '@saas/types';
import { cn } from '@saas/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

const KIND_LABEL: Record<TenantPortalCalendarKindDto, string> = {
  invoice: 'Invoice',
  payment: 'Payment',
  maintenance: 'Maintenance',
  rent_due: 'Rent due',
  login: 'Sign in',
  logout: 'Sign out',
  lease: 'Lease',
  notice: 'Notice',
  document: 'Document',
  password: 'Password',
};

const KIND_CLASS: Record<TenantPortalCalendarKindDto, string> = {
  invoice: 'bg-[#fff4e5] text-[#8a5a00]',
  payment: 'bg-orange-soft text-orange-deep',
  maintenance: 'bg-[#eef6ff] text-[#1d4e89]',
  rent_due: 'bg-[#fff4f3] text-orange',
  login: 'bg-cream-deep text-ink-soft',
  logout: 'bg-cream-deep text-ink-soft',
  lease: 'bg-[#f3eefe] text-[#5b3d8f]',
  notice: 'bg-[#fff7ed] text-[#9a3412]',
  document: 'bg-[#f1f5f4] text-[#3f4f4a]',
  password: 'bg-cream-deep text-ink-soft',
};

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date: Date) {
  const copy = startOfDay(date);
  const day = copy.getDay();
  copy.setDate(copy.getDate() + (day === 0 ? -6 : 1 - day));
  return copy;
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function EventChip({
  event,
  selected,
  onSelect,
}: {
  event: TenantPortalCalendarEventDto;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(event.id)}
      className={cn(
        'group relative w-full rounded-xl px-2 py-1.5 text-left',
        KIND_CLASS[event.kind],
        selected && 'ring-2 ring-orange ring-offset-1',
      )}
    >
      <p className="truncate text-[10px] font-semibold tracking-wide uppercase">
        {formatClock(event.occurredAt)} · {KIND_LABEL[event.kind]}
      </p>
      <p className="truncate text-[11px] font-semibold">{event.title}</p>
      <span
        role="tooltip"
        className="pointer-events-none absolute top-full left-0 z-30 mt-1 hidden w-52 rounded-2xl bg-ink p-3 text-white shadow-lg group-hover:block"
      >
        <span className="block text-[11px] font-semibold tracking-wide text-white/70 uppercase">
          {KIND_LABEL[event.kind]}
        </span>
        <span className="mt-1 block text-xs font-semibold">{event.title}</span>
        <span className="mt-1 block text-[11px] text-white/75">
          {formatWhen(event.occurredAt)}
        </span>
        <span className="mt-1 block text-[11px] leading-4 text-white/90">
          {event.detail}
        </span>
      </span>
    </button>
  );
}

function formatClock(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

const VISIBLE_PER_DAY = 3;

export function PortalTenancyCalendar() {
  const { data, isLoading } = useTenantPortalCalendar();
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [agendaKey, setAgendaKey] = useState<string | null>(null);
  const events = data ?? [];
  const start = addDays(startOfWeek(new Date()), weekOffset * 7);
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const end = days[6] ?? start;
  const todayKey = dayKey(new Date());
  const byDay = useMemo(() => {
    const grouped = new Map<string, TenantPortalCalendarEventDto[]>();
    for (const event of events) {
      const date = new Date(event.occurredAt);
      if (Number.isNaN(date.getTime())) continue;
      const key = dayKey(date);
      grouped.set(key, [...(grouped.get(key) ?? []), event]);
    }
    for (const rows of grouped.values()) {
      rows.sort(
        (left, right) =>
          new Date(left.occurredAt).getTime() -
          new Date(right.occurredAt).getTime(),
      );
    }
    return grouped;
  }, [events]);
  const selected = events.find((event) => event.id === selectedId) ?? null;
  const agenda = agendaKey ? (byDay.get(agendaKey) ?? []) : [];
  const agendaDay = days.find((day) => dayKey(day) === agendaKey) ?? null;

  return (
    <article className="desk-card min-w-0 rounded-[1.75rem] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">Tenancy calendar</p>
          <p className="mt-0.5 text-xs text-muted">
            {start.toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'short',
            })}{' '}
            –{' '}
            {end.toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </p>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Previous week"
            onClick={() => {
              setWeekOffset((value) => value - 1);
              setAgendaKey(null);
              setSelectedId(null);
            }}
            className="grid size-8 place-items-center rounded-full text-muted hover:bg-cream hover:text-ink"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="This week"
            onClick={() => {
              setWeekOffset(0);
              setAgendaKey(null);
              setSelectedId(null);
            }}
            className="rounded-full px-3 text-xs font-semibold text-ink-soft hover:bg-cream"
          >
            Today
          </button>
          <button
            type="button"
            aria-label="Next week"
            onClick={() => {
              setWeekOffset((value) => value + 1);
              setAgendaKey(null);
              setSelectedId(null);
            }}
            className="grid size-8 place-items-center rounded-full text-muted hover:bg-cream hover:text-ink"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {selected ? (
        <div className="mt-4 rounded-[24px] border border-line bg-cream px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wide text-orange uppercase">
                {KIND_LABEL[selected.kind]}
              </p>
              <p className="mt-1 font-semibold text-ink">{selected.title}</p>
              <p className="mt-0.5 text-xs text-muted">
                {formatWhen(selected.occurredAt)}
              </p>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                {selected.detail}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="text-xs font-semibold text-muted hover:text-ink"
            >
              Close
            </button>
          </div>
        </div>
      ) : agendaDay && agenda.length > VISIBLE_PER_DAY ? (
        <div className="mt-4 rounded-[24px] border border-line bg-cream px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink">
              {agendaDay.toLocaleDateString(undefined, {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
              })}
              <span className="ml-2 text-xs font-medium text-muted">
                {agenda.length} activities
              </span>
            </p>
            <button
              type="button"
              onClick={() => setAgendaKey(null)}
              className="text-xs font-semibold text-muted hover:text-ink"
            >
              Close
            </button>
          </div>
          <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto">
            {agenda.map((event) => (
              <li key={event.id}>
                <EventChip
                  event={event}
                  selected={false}
                  onSelect={setSelectedId}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-4 min-w-0 overflow-x-auto">
        <div className="grid min-w-[48rem] grid-cols-7 gap-2">
          {days.map((day) => {
            const key = dayKey(day);
            const rows = byDay.get(key) ?? [];
            const current = key === todayKey;
            return (
              <div key={key} className="min-w-0">
                <div className="pb-2 text-center">
                  <p
                    className={cn(
                      'text-[11px]',
                      current ? 'text-orange' : 'text-muted',
                    )}
                  >
                    {day.toLocaleDateString(undefined, { weekday: 'short' })}
                  </p>
                  <p
                    className={cn(
                      'text-sm font-semibold',
                      current ? 'text-orange' : 'text-ink',
                    )}
                  >
                    {day.getDate()}
                  </p>
                </div>
                <div className="flex min-h-36 flex-col gap-1.5 rounded-2xl bg-cream/70 p-1.5">
                  {isLoading ? (
                    <div className="h-10 animate-pulse rounded-xl bg-white" />
                  ) : rows.length === 0 ? (
                    <p className="px-1 py-3 text-center text-[10px] text-muted">
                      No activity
                    </p>
                  ) : (
                    <>
                      {rows.slice(0, VISIBLE_PER_DAY).map((event) => (
                        <EventChip
                          key={event.id}
                          event={event}
                          selected={selectedId === event.id}
                          onSelect={(id) =>
                            setSelectedId((currentId) =>
                              currentId === id ? null : id,
                            )
                          }
                        />
                      ))}
                      {rows.length > VISIBLE_PER_DAY ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(null);
                            setAgendaKey((current) =>
                              current === key ? null : key,
                            );
                          }}
                          className="rounded-xl px-2 py-1.5 text-left text-[11px] font-semibold text-orange hover:bg-white"
                        >
                          +{rows.length - VISIBLE_PER_DAY} more
                        </button>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}
