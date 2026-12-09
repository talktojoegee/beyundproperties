'use client';

import { ApiError } from '@saas/api-client';
import {
  MaintenanceScheduleDto,
  TenantPortalMaintenanceDto,
  TenantPortalMaintenancePriorityDto,
  TenantPortalMaintenanceStatusDto,
} from '@saas/types';
import { SearchableSelect, cn } from '@saas/ui';
import { MessageSquare, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { buttonClass, controlClass } from '../desk/ui';
import {
  useCreatePortalMaintenance,
  useTenantPortalMaintenancePage,
  useTenantPortalMaintenanceSchedules,
} from '../../lib/tenant-portal';

const CATEGORIES = [
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'electrical', label: 'Electrical' },
  { value: 'appliance', label: 'Appliance' },
  { value: 'hvac', label: 'HVAC' },
  { value: 'security', label: 'Security' },
  { value: 'general', label: 'General' },
] as const;

export const PRIORITY_LABEL: Record<
  TenantPortalMaintenancePriorityDto,
  string
> = {
  low: 'Low',
  normal: 'Normal',
  urgent: 'High',
};

const COLUMNS: {
  label: string;
  statuses: TenantPortalMaintenanceStatusDto[];
}[] = [
  { label: 'New', statuses: ['open'] },
  { label: 'In progress', statuses: ['in_progress'] },
  { label: 'In review', statuses: ['in_review'] },
  { label: 'Resolved', statuses: ['resolved', 'closed'] },
];

const FREQUENCY_LABEL: Record<MaintenanceScheduleDto['frequency'], string> = {
  weekly: 'Every week',
  monthly: 'Every month',
  quarterly: 'Every quarter',
  yearly: 'Every year',
};

export function categoryLabel(value: string) {
  return CATEGORIES.find((item) => item.value === value)?.label ?? value;
}

function requestNumber(id: string) {
  return `#${id.replace(/-/g, '').slice(-6).toUpperCase()}`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? 'T') + (parts[1]?.[0] ?? '');
}

export function TenantPortalMaintenancePage() {
  const router = useRouter();
  const [tab, setTab] = useState<'board' | 'recurring'>('board');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const requests = useTenantPortalMaintenancePage({
    page: 1,
    pageSize: 100,
    debouncedQuery: debounced,
    from: '',
    to: '',
    status: '',
  });
  const schedules = useTenantPortalMaintenanceSchedules();
  const create = useCreatePortalMaintenance();
  const [composer, setComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<(typeof CATEGORIES)[number]['value']>('general');
  const [priority, setPriority] =
    useState<TenantPortalMaintenancePriorityDto>('normal');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const rows = requests.data?.items ?? [];

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const created = await create.mutateAsync({
        title,
        category,
        priority,
        description,
      });
      setTitle('');
      setDescription('');
      setPriority('normal');
      setCategory('general');
      setComposer(false);
      router.push(`/portal/maintenance/${created.id}`);
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'The request could not be sent.',
      );
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex gap-6 border-b border-line">
            <TabButton active={tab === 'board'} onClick={() => setTab('board')}>
              Requests Board
            </TabButton>
            <TabButton
              active={tab === 'recurring'}
              onClick={() => setTab('recurring')}
            >
              Recurring
            </TabButton>
          </div>
        </div>
        <button
          type="button"
          className={buttonClass('primary', 'h-10 px-4')}
          onClick={() => {
            setTab('board');
            setComposer((open) => !open);
          }}
        >
          <Plus className="size-4" />
          New request
        </button>
      </div>

      {error ? (
        <p className="rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
          {error}
        </p>
      ) : null}

      {composer ? (
        <form
          onSubmit={submit}
          className="rounded-[28px] border border-line bg-paper p-5"
        >
          <p className="font-semibold text-ink">New maintenance request</p>
          <p className="mt-1 text-sm text-muted">
            It lands in New. Your property manager moves it, and only they can
            close it. You cannot edit or delete a request after it is sent.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <input
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Short title"
              className={controlClass}
            />
            <SearchableSelect
              ariaLabel="Category"
              searchable={false}
              value={category}
              onChange={(value) => setCategory(value as typeof category)}
              options={[...CATEGORIES]}
            />
            <SearchableSelect
              ariaLabel="Priority"
              searchable={false}
              value={priority}
              onChange={(value) => setPriority(value as typeof priority)}
              options={[
                { value: 'low', label: 'Low' },
                { value: 'normal', label: 'Normal' },
                { value: 'urgent', label: 'High' },
              ]}
            />
          </div>
          <textarea
            required
            minLength={8}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What happened, and where in the unit?"
            className="mt-3 min-h-28 w-full rounded-3xl border border-line bg-paper px-4 py-3 text-base text-ink outline-none placeholder:text-muted focus-visible:border-orange-deep"
          />
          <div className="mt-3 flex gap-2">
            <button
              type="submit"
              className={buttonClass('primary', 'h-10 px-4')}
              disabled={create.isPending}
            >
              {create.isPending ? 'Sending' : 'Send request'}
            </button>
            <button
              type="button"
              className={buttonClass('line', 'h-10 px-4')}
              onClick={() => {
                setTitle('');
                setDescription('');
                setCategory('general');
                setPriority('normal');
              }}
            >
              Reset
            </button>
            <button
              type="button"
              className={buttonClass('line', 'h-10 px-4')}
              onClick={() => setComposer(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {tab === 'board' ? (
        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink">
              Request Board{' '}
              <span className="text-sm font-medium text-muted">
                {requests.data?.summary.total ?? rows.length} total
              </span>
            </h2>
            <label className="relative block w-full sm:w-64">
              <span className="sr-only">Search requests</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search requests"
                className="h-10 w-full rounded-xl border border-line bg-paper pr-3 pl-9 text-sm text-ink outline-none placeholder:text-muted focus-visible:border-orange"
              />
            </label>
          </div>
          {requests.isLoading ? (
            <p className="text-sm text-muted">Loading requests…</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {COLUMNS.map((column) => {
                const cards = rows.filter((row) =>
                  column.statuses.includes(row.status),
                );
                return (
                  <div
                    key={column.label}
                    className="flex min-w-0 flex-col rounded-2xl bg-white p-3 ring-1 ring-black/5"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                        {column.label}
                      </p>
                      <span className="rounded-full bg-cream-deep px-2 py-0.5 text-xs font-semibold text-ink-soft">
                        {cards.length}
                      </span>
                    </div>
                    <div className="space-y-3">
                      {cards.length === 0 ? (
                        <p className="px-1 py-6 text-center text-xs text-muted">
                          Nothing here
                        </p>
                      ) : (
                        cards.map((request) => (
                          <RequestCard key={request.id} request={request} />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-ink">Recurring</h2>
          <p className="max-w-xl text-sm text-muted">
            Visits your property manager repeats. A new request is not opened
            from here — they book the work and move it on the board.
          </p>
          {schedules.isLoading ? (
            <p className="text-sm text-muted">Loading schedules…</p>
          ) : (schedules.data ?? []).length === 0 ? (
            <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-muted ring-1 ring-black/5">
              No recurring maintenance is scheduled for this unit.
            </p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {(schedules.data ?? []).map((schedule) => (
                <li
                  key={schedule.id}
                  className="rounded-2xl bg-white p-4 ring-1 ring-black/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">{schedule.title}</p>
                      <p className="mt-1 text-sm text-muted">
                        {schedule.place}
                      </p>
                    </div>
                    <PriorityPill priority={schedule.priority} />
                  </div>
                  <p className="mt-3 text-sm text-ink-soft">
                    {FREQUENCY_LABEL[schedule.frequency]} · next{' '}
                    {new Date(schedule.nextDueOn).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                  {schedule.description ? (
                    <p className="mt-2 text-sm leading-6 text-ink-soft">
                      {schedule.description}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        '-mb-px border-b-2 px-1 pb-2 text-sm font-semibold',
        active ? 'border-orange text-orange' : 'border-transparent text-muted',
      )}
    >
      {children}
    </button>
  );
}

function RequestCard({ request }: { request: TenantPortalMaintenanceDto }) {
  return (
    <Link
      href={`/portal/maintenance/${request.id}`}
      className="block rounded-2xl border border-line bg-paper p-3 transition hover:border-orange/40"
    >
      <p className="text-xs font-medium text-muted">
        {requestNumber(request.id)}
      </p>
      <p className="mt-1 text-sm font-semibold text-ink">{request.title}</p>
      <p className="mt-1 line-clamp-2 text-xs text-muted">{request.place}</p>
      <div className="mt-3">
        <PriorityPill priority={request.priority} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="inline-flex size-7 items-center justify-center rounded-full bg-orange-soft text-[11px] font-semibold text-orange-deep">
          {initials(request.residentName || 'You')}
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-muted">
          <MessageSquare className="size-3.5" />
          {request.messageCount}
        </span>
      </div>
    </Link>
  );
}

function PriorityPill({
  priority,
}: {
  priority: TenantPortalMaintenancePriorityDto;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
        priority === 'urgent' && 'bg-[#fde8e8] text-[#c00000]',
        priority === 'normal' && 'bg-[#e8f0ff] text-[#1d4ed8]',
        priority === 'low' && 'bg-[#e7f8ee] text-[#15803d]',
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {PRIORITY_LABEL[priority]}
    </span>
  );
}
