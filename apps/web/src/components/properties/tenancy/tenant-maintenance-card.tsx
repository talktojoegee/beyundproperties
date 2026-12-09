'use client';

import { ApiError } from '@saas/api-client';
import {
  usePostResidentMaintenanceMessage,
  useResidentMaintenance,
  useResidentMaintenanceThread,
  useUpdateResidentMaintenance,
} from '@saas/hooks';
import { TenantPortalMaintenanceDto } from '@saas/types';
import {
  Card,
  CardBody,
  CardHeader,
  cn,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { FormEvent, useState } from 'react';

const STATUS_LABEL: Record<TenantPortalMaintenanceDto['status'], string> = {
  open: 'New',
  in_progress: 'In progress',
  in_review: 'In review',
  resolved: 'Resolved',
  closed: 'Closed',
};

function finished(status: string) {
  return status === 'resolved' || status === 'closed';
}

export function TenantMaintenanceCard({ residentId }: { residentId: string }) {
  const requests = useResidentMaintenance(residentId);
  const update = useUpdateResidentMaintenance();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const thread = useResidentMaintenanceThread(residentId, selectedId);
  const send = usePostResidentMaintenanceMessage();
  const [body, setBody] = useState('');

  async function changeStatus(
    requestId: string,
    status: TenantPortalMaintenanceDto['status'],
  ) {
    try {
      await update.mutateAsync({ residentId, requestId, status });
      notifyTransactionSuccess('Maintenance status updated');
    } catch (error) {
      notifyTransactionError(
        'Could not update request',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  async function reply(event: FormEvent) {
    event.preventDefault();
    if (!selectedId || !body.trim()) return;
    try {
      await send.mutateAsync({
        residentId,
        requestId: selectedId,
        body: body.trim(),
      });
      setBody('');
    } catch (error) {
      notifyTransactionError(
        'Could not send reply',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  const selected = thread.data;
  const done = selected ? finished(selected.request.status) : false;

  return (
    <Card>
      <CardHeader
        title="Maintenance"
        description="Reply on a request until the work is done. Only you can mark it resolved or closed."
      />
      <CardBody className="space-y-3">
        {requests.isLoading ? (
          <p className="text-sm text-slate-500">Loading requests…</p>
        ) : null}
        {(requests.data ?? []).length === 0 && !requests.isLoading ? (
          <p className="text-sm text-slate-500">No maintenance requests yet.</p>
        ) : null}
        <ul className="divide-y divide-slate-100">
          {(requests.data ?? []).map((request) => (
            <li
              key={request.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedId((current) =>
                    current === request.id ? null : request.id,
                  );
                  setBody('');
                }}
                className={cn(
                  'min-w-0 flex-1 rounded-lg px-2 py-1 text-left',
                  selectedId === request.id && 'bg-slate-50',
                )}
              >
                <p className="truncate text-sm font-medium text-slate-900">
                  {request.title}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {request.category} · {request.priority}
                </p>
              </button>
              <select
                aria-label={`Status for ${request.title}`}
                value={request.status}
                disabled={update.isPending}
                onChange={(event) =>
                  changeStatus(
                    request.id,
                    event.target.value as TenantPortalMaintenanceDto['status'],
                  )
                }
                className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm"
              >
                {Object.entries(STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
        {selectedId && selected ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm font-medium text-slate-900">
              {selected.request.title}
            </p>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
              {selected.messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    'max-w-[85%] rounded-2xl px-3 py-2 text-sm',
                    message.author === 'staff'
                      ? 'ml-auto bg-slate-900 text-white'
                      : 'bg-white text-slate-800',
                  )}
                >
                  <p
                    className={cn(
                      'text-[11px]',
                      message.author === 'staff'
                        ? 'text-white/70'
                        : 'text-slate-500',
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
                This request is{' '}
                {STATUS_LABEL[selected.request.status].toLowerCase()}. The
                tenant can no longer reply.
              </p>
            ) : (
              <form onSubmit={reply} className="mt-3 space-y-2">
                <textarea
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  placeholder="Reply to the tenant"
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={send.isPending || !body.trim()}
                  className="h-9 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white disabled:opacity-40"
                >
                  {send.isPending ? 'Sending' : 'Send reply'}
                </button>
              </form>
            )}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
