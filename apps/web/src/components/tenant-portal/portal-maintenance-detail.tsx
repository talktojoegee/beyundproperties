'use client';

import { ApiError } from '@saas/api-client';
import { MaintenanceMessageDto } from '@saas/types';
import { cn } from '@saas/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { buttonClass } from '../desk/ui';
import {
  usePostPortalMaintenanceMessage,
  useTenantPortalMaintenanceThread,
} from '../../lib/tenant-portal';
import { StatusPill } from './portal-ledger';
import { categoryLabel, PRIORITY_LABEL } from './portal-maintenance';

const STATUS_LABEL = {
  open: 'New',
  in_progress: 'In progress',
  in_review: 'In review',
  resolved: 'Resolved',
  closed: 'Closed',
} as const;

function requestNumber(id: string) {
  return `MNT-${id.replace(/-/g, '').slice(-6).toUpperCase()}`;
}

function formatWhen(value: string) {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function finished(status: string) {
  return status === 'resolved' || status === 'closed';
}

export function TenantPortalMaintenanceDetail({
  requestId,
}: {
  requestId: string;
}) {
  const thread = useTenantPortalMaintenanceThread(requestId);
  const send = usePostPortalMaintenanceMessage(requestId);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const messages = thread.data?.messages ?? [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;
    setError(null);
    try {
      await send.mutateAsync(text);
      setBody('');
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'The message could not be sent.',
      );
    }
  }

  if (thread.isLoading) {
    return <p className="text-sm text-muted">Loading request…</p>;
  }

  if (thread.isError || !thread.data) {
    return (
      <div className="space-y-3">
        <Link
          href="/portal/maintenance"
          className="inline-flex items-center gap-2 text-sm font-semibold text-orange"
        >
          <ArrowLeft className="size-4" />
          Maintenance
        </Link>
        <p className="text-sm text-muted">This request could not be opened.</p>
      </div>
    );
  }

  const request = thread.data.request;
  const done = finished(request.status);

  return (
    <div className="min-w-0 space-y-4">
      <Link
        href="/portal/maintenance"
        className="inline-flex items-center gap-2 text-sm font-semibold text-orange"
      >
        <ArrowLeft className="size-4" />
        Maintenance
      </Link>
      <article className="desk-card overflow-hidden rounded-[1.75rem]">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">
              {requestNumber(request.id)}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-ink">
              {request.title}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {categoryLabel(request.category)} ·{' '}
              {PRIORITY_LABEL[request.priority]} ·{' '}
              {new Date(request.createdAt).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </p>
          </div>
          <StatusPill
            tone={
              done
                ? 'success'
                : request.status === 'in_progress'
                  ? 'progress'
                  : 'warning'
            }
          >
            {STATUS_LABEL[request.status]}
          </StatusPill>
        </div>
        <div className="max-h-[28rem] space-y-3 overflow-y-auto px-5 py-5">
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              mine={message.author === 'resident'}
            />
          ))}
          <div ref={endRef} />
        </div>
        {done ? (
          <p className="border-t border-line px-5 py-4 text-sm text-muted">
            This request is {STATUS_LABEL[request.status].toLowerCase()}. Only
            your property manager can close it, and the conversation stops here.
          </p>
        ) : (
          <form onSubmit={submit} className="border-t border-line px-5 py-4">
            {error ? (
              <p className="mb-2 text-sm text-orange-deep">{error}</p>
            ) : null}
            <label className="block">
              <span className="sr-only">Message</span>
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Write a reply"
                rows={3}
                className="w-full resize-none rounded-3xl border border-line bg-paper px-4 py-3 text-sm text-ink outline-none placeholder:text-muted focus-visible:border-orange"
              />
            </label>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted">
                Only your property manager can close this request.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className={buttonClass('line', 'h-10 px-4')}
                  onClick={() => setBody('')}
                  disabled={!body}
                >
                  Reset
                </button>
                <button
                  type="submit"
                  className={buttonClass('primary', 'h-10 px-4')}
                  disabled={send.isPending || !body.trim()}
                >
                  {send.isPending ? 'Sending' : 'Send'}
                </button>
              </div>
            </div>
          </form>
        )}
      </article>
    </div>
  );
}

function MessageBubble({
  message,
  mine,
}: {
  message: MaintenanceMessageDto;
  mine: boolean;
}) {
  return (
    <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[36rem] rounded-3xl px-4 py-3',
          mine ? 'bg-orange-soft text-ink' : 'bg-cream text-ink',
        )}
      >
        <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
          {mine ? 'You' : message.authorName}
          <span className="px-1.5 font-normal normal-case tracking-normal">
            {formatWhen(message.createdAt)}
          </span>
        </p>
        <p className="mt-1 text-sm leading-6 whitespace-pre-wrap">
          {message.body}
        </p>
      </div>
    </div>
  );
}
