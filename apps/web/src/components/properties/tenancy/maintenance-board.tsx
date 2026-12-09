'use client';

import { ApiError } from '@saas/api-client';
import {
  useCreateMaintenanceSchedule,
  useMaintenanceBoard,
  useMaintenanceSchedules,
  usePostResidentMaintenanceMessage,
  useResidentMaintenanceThread,
  useResidents,
  useUpdateMaintenanceSchedule,
  useUpdateResidentMaintenance,
} from '@saas/hooks';
import {
  MaintenanceScheduleDto,
  TenantPortalMaintenanceDto,
  TenantPortalMaintenancePriorityDto,
  TenantPortalMaintenanceStatusDto,
} from '@saas/types';
import { cn, notifyTransactionError, notifyTransactionSuccess } from '@saas/ui';
import { MessageSquare, Search } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

const COLUMNS: {
  label: string;
  drop: TenantPortalMaintenanceStatusDto;
  statuses: TenantPortalMaintenanceStatusDto[];
}[] = [
  { label: 'New', drop: 'open', statuses: ['open'] },
  { label: 'In progress', drop: 'in_progress', statuses: ['in_progress'] },
  { label: 'In review', drop: 'in_review', statuses: ['in_review'] },
  { label: 'Resolved', drop: 'resolved', statuses: ['resolved', 'closed'] },
];

const PRIORITY_LABEL: Record<TenantPortalMaintenancePriorityDto, string> = {
  low: 'Low',
  normal: 'Normal',
  urgent: 'High',
};

const FREQUENCY_LABEL: Record<MaintenanceScheduleDto['frequency'], string> = {
  weekly: 'Every week',
  monthly: 'Every month',
  quarterly: 'Every quarter',
  yearly: 'Every year',
};

function requestNumber(id: string) {
  return `#${id.replace(/-/g, '').slice(-6).toUpperCase()}`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'T';
}

export function MaintenanceBoard() {
  const [tab, setTab] = useState<'board' | 'recurring'>('board');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const board = useMaintenanceBoard(debounced);
  const update = useUpdateResidentMaintenance();
  const [selected, setSelected] = useState<{
    residentId: string;
    requestId: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const rows = board.data ?? [];

  async function move(
    request: TenantPortalMaintenanceDto,
    status: TenantPortalMaintenanceStatusDto,
  ) {
    if (request.status === status) return;
    if (
      status === 'resolved' &&
      (request.status === 'resolved' || request.status === 'closed')
    ) {
      return;
    }
    try {
      await update.mutateAsync({
        residentId: request.residentId,
        requestId: request.id,
        status,
      });
    } catch (error) {
      notifyTransactionError(
        'Could not move request',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-6 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('board')}
          className={cn(
            '-mb-px border-b-2 pb-2 text-sm font-semibold',
            tab === 'board'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500',
          )}
        >
          Requests Board
        </button>
        <button
          type="button"
          onClick={() => setTab('recurring')}
          className={cn(
            '-mb-px border-b-2 pb-2 text-sm font-semibold',
            tab === 'recurring'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500',
          )}
        >
          Recurring
        </button>
      </div>

      {tab === 'board' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">
              Request Board{' '}
              <span className="text-sm font-medium text-slate-500">
                {rows.length} total
              </span>
            </h2>
            <label className="relative block w-full sm:w-64">
              <span className="sr-only">Search tenants</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tenants"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-sm outline-none focus:border-slate-400"
              />
            </label>
          </div>
          {board.isLoading ? (
            <p className="text-sm text-slate-500">Loading requests…</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {COLUMNS.map((column) => {
                const cards = rows.filter((row) =>
                  column.statuses.includes(row.status),
                );
                return (
                  <div
                    key={column.label}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const raw = event.dataTransfer.getData('text/plain');
                      const request = rows.find((row) => row.id === raw);
                      if (request) void move(request, column.drop);
                    }}
                    className="flex min-w-0 flex-col rounded-2xl bg-slate-50 p-3"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                        {column.label}
                      </p>
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">
                        {cards.length}
                      </span>
                    </div>
                    <div className="space-y-3">
                      {cards.map((request) => (
                        <article
                          key={request.id}
                          draggable
                          onDragStart={(event) =>
                            event.dataTransfer.setData('text/plain', request.id)
                          }
                          className="cursor-grab rounded-2xl border border-slate-200 bg-white p-3 active:cursor-grabbing"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-medium text-slate-400">
                              {requestNumber(request.id)}
                            </p>
                            <button
                              type="button"
                              className="text-xs font-medium text-slate-500 hover:text-slate-900"
                              onClick={() =>
                                setSelected({
                                  residentId: request.residentId,
                                  requestId: request.id,
                                })
                              }
                            >
                              Open
                            </button>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-slate-900">
                            {request.title}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                            {request.place}
                          </p>
                          <div className="mt-3">
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                                request.priority === 'urgent' &&
                                  'bg-rose-50 text-rose-600',
                                request.priority === 'normal' &&
                                  'bg-blue-50 text-blue-600',
                                request.priority === 'low' &&
                                  'bg-emerald-50 text-emerald-600',
                              )}
                            >
                              <span className="size-1.5 rounded-full bg-current" />
                              {PRIORITY_LABEL[request.priority]}
                            </span>
                          </div>
                          <div className="mt-3 flex items-center justify-between">
                            <span className="inline-flex items-center gap-2 text-xs text-slate-600">
                              <span className="inline-flex size-7 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold">
                                {initials(request.residentName)}
                              </span>
                              {request.residentName}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                              <MessageSquare className="size-3.5" />
                              {request.messageCount}
                            </span>
                          </div>
                          {request.status !== 'closed' ? (
                            <button
                              type="button"
                              className="mt-3 text-xs font-medium text-slate-500 hover:text-slate-900"
                              onClick={() => void move(request, 'closed')}
                            >
                              Close request
                            </button>
                          ) : (
                            <p className="mt-3 text-xs text-slate-400">
                              Closed
                            </p>
                          )}
                        </article>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {selected ? (
            <ManagerThread
              residentId={selected.residentId}
              requestId={selected.requestId}
              onClose={() => setSelected(null)}
            />
          ) : null}
        </>
      ) : (
        <RecurringPanel />
      )}
    </div>
  );
}

function ManagerThread({
  residentId,
  requestId,
  onClose,
}: {
  residentId: string;
  requestId: string;
  onClose: () => void;
}) {
  const thread = useResidentMaintenanceThread(residentId, requestId);
  const send = usePostResidentMaintenanceMessage();
  const [body, setBody] = useState('');
  const done =
    thread.data?.request.status === 'resolved' ||
    thread.data?.request.status === 'closed';

  async function reply(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    try {
      await send.mutateAsync({ residentId, requestId, body: body.trim() });
      setBody('');
    } catch (error) {
      notifyTransactionError(
        'Could not send reply',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {thread.data?.request.title ?? 'Request'}
          </p>
          <p className="text-xs text-slate-500">
            Only a manager can close this. Drag the card to move it.
          </p>
        </div>
        <button
          type="button"
          className="text-sm text-slate-500"
          onClick={onClose}
        >
          Close panel
        </button>
      </div>
      <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
        {(thread.data?.messages ?? []).map((message) => (
          <div
            key={message.id}
            className={cn(
              'max-w-[85%] rounded-2xl px-3 py-2 text-sm',
              message.author === 'staff'
                ? 'ml-auto bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-800',
            )}
          >
            <p
              className={cn(
                'text-[11px]',
                message.author === 'staff' ? 'text-white/70' : 'text-slate-500',
              )}
            >
              {message.author === 'staff' ? 'You' : message.authorName}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{message.body}</p>
          </div>
        ))}
      </div>
      {done ? (
        <p className="mt-3 text-xs text-slate-500">
          This request is finished. The tenant can no longer reply.
        </p>
      ) : (
        <form onSubmit={reply} className="mt-3 flex gap-2">
          <input
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Reply to the tenant"
            className="h-10 flex-1 rounded-xl border border-slate-200 px-3 text-sm"
          />
          <button
            type="submit"
            disabled={send.isPending || !body.trim()}
            className="h-10 rounded-xl bg-slate-900 px-3 text-sm font-medium text-white disabled:opacity-40"
          >
            Send
          </button>
        </form>
      )}
    </section>
  );
}

function RecurringPanel() {
  const schedules = useMaintenanceSchedules();
  const residents = useResidents({ page: 1, limit: 50 });
  const create = useCreateMaintenanceSchedule();
  const update = useUpdateMaintenanceSchedule();
  const [residentId, setResidentId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('general');
  const [frequency, setFrequency] =
    useState<MaintenanceScheduleDto['frequency']>('quarterly');
  const [priority, setPriority] =
    useState<TenantPortalMaintenancePriorityDto>('normal');
  const [nextDueOn, setNextDueOn] = useState('');
  const [description, setDescription] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await create.mutateAsync({
        residentId,
        title,
        category,
        description,
        priority,
        frequency,
        nextDueOn,
      });
      setTitle('');
      setDescription('');
      notifyTransactionSuccess('Recurring maintenance saved');
    } catch (error) {
      notifyTransactionError(
        'Could not save schedule',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
      <form
        onSubmit={submit}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
      >
        <p className="text-sm font-semibold text-slate-900">
          New recurring job
        </p>
        <select
          required
          value={residentId}
          onChange={(event) => setResidentId(event.target.value)}
          className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
        >
          <option value="">Tenant</option>
          {(residents.data?.data ?? []).map((resident) => (
            <option key={resident.id} value={resident.id}>
              {resident.firstName} {resident.lastName}
            </option>
          ))}
        </select>
        <input
          required
          minLength={3}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Title"
          className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-10 rounded-xl border border-slate-200 px-2 text-sm"
          >
            <option value="general">General</option>
            <option value="plumbing">Plumbing</option>
            <option value="electrical">Electrical</option>
            <option value="hvac">HVAC</option>
            <option value="appliance">Appliance</option>
            <option value="security">Security</option>
          </select>
          <select
            value={frequency}
            onChange={(event) =>
              setFrequency(
                event.target.value as MaintenanceScheduleDto['frequency'],
              )
            }
            className="h-10 rounded-xl border border-slate-200 px-2 text-sm"
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={priority}
            onChange={(event) =>
              setPriority(
                event.target.value as TenantPortalMaintenancePriorityDto,
              )
            }
            className="h-10 rounded-xl border border-slate-200 px-2 text-sm"
          >
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="urgent">High</option>
          </select>
          <input
            required
            type="date"
            value={nextDueOn}
            onChange={(event) => setNextDueOn(event.target.value)}
            className="h-10 rounded-xl border border-slate-200 px-2 text-sm"
          />
        </div>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What should happen each visit?"
          rows={3}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={create.isPending}
          className="h-10 rounded-xl bg-slate-900 px-3 text-sm font-medium text-white disabled:opacity-40"
        >
          {create.isPending ? 'Saving' : 'Save schedule'}
        </button>
      </form>
      <ul className="space-y-3">
        {(schedules.data ?? []).map((schedule) => (
          <li
            key={schedule.id}
            className="rounded-2xl border border-slate-200 bg-white p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{schedule.title}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {schedule.residentName} · {schedule.place}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {FREQUENCY_LABEL[schedule.frequency]} · next{' '}
                  {schedule.nextDueOn}
                </p>
              </div>
              <button
                type="button"
                className="text-sm font-medium text-slate-600"
                onClick={() =>
                  update.mutate(
                    { id: schedule.id, active: !schedule.active },
                    {
                      onSuccess: () =>
                        notifyTransactionSuccess(
                          schedule.active
                            ? 'Schedule paused'
                            : 'Schedule resumed',
                        ),
                    },
                  )
                }
              >
                {schedule.active ? 'Pause' : 'Resume'}
              </button>
            </div>
          </li>
        ))}
        {!schedules.isLoading && (schedules.data ?? []).length === 0 ? (
          <li className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
            No recurring jobs yet.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
