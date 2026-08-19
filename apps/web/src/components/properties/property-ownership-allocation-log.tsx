'use client';

import { usePropertyOwnershipHistory } from '@saas/hooks';
import type { PropertyOwnershipEventDto } from '@saas/types';
import { Badge, Card, CardBody, CardHeader, Pagination, cn } from '@saas/ui';
import {
  ArrowRightLeft,
  History,
  MinusCircle,
  Pencil,
  PlusCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const EVENT_CONFIG: Record<
  PropertyOwnershipEventDto['eventType'],
  {
    label: string;
    tone: 'green' | 'blue' | 'amber' | 'red';
    icon: typeof PlusCircle;
    dot: string;
  }
> = {
  allocated: {
    label: 'Allocated',
    tone: 'green',
    icon: PlusCircle,
    dot: 'bg-emerald-500',
  },
  updated: {
    label: 'Updated',
    tone: 'blue',
    icon: Pencil,
    dot: 'bg-sky-500',
  },
  transferred: {
    label: 'Transferred',
    tone: 'amber',
    icon: ArrowRightLeft,
    dot: 'bg-amber-500',
  },
  removed: {
    label: 'Removed',
    tone: 'red',
    icon: MinusCircle,
    dot: 'bg-rose-500',
  },
};

function formatEventDescription(event: PropertyOwnershipEventDto) {
  switch (event.eventType) {
    case 'allocated':
      return `${event.ownerName} allocated ${event.ownershipPct}% ownership`;
    case 'updated':
      return `${event.ownerName} share updated to ${event.ownershipPct}%${
        event.previousPct ? ` (was ${event.previousPct}%)` : ''
      }`;
    case 'transferred':
      return event.fromOwnerName
        ? `${event.ownershipPct}% transferred from ${event.fromOwnerName} to ${event.ownerName}`
        : `${event.ownershipPct}% transferred to ${event.ownerName}`;
    case 'removed':
      return `${event.ownerName} removed${
        event.previousPct ? ` (was ${event.previousPct}%)` : ''
      }`;
    default:
      return event.ownerName;
  }
}

export function PropertyOwnershipAllocationLog({
  propertyId,
}: {
  propertyId: string;
}) {
  const [page, setPage] = useState(1);
  const limit = 10;
  const { data, isLoading } = usePropertyOwnershipHistory({
    page,
    limit,
    propertyId,
  });

  return (
    <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-700">
      <CardHeader
        title="Allocation log"
        description="History of ownership allocations, updates, transfers, and removals for this property."
        action={
          <Link
            href="/dashboard/audit-trail"
            className="text-sm font-medium text-brand-600 hover:underline"
          >
            Full audit trail
          </Link>
        }
      />
      <CardBody>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            ))}
          </div>
        ) : !data?.data.length ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-6 py-10 text-center dark:border-slate-700">
            <History className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
              No allocation activity yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ownership changes will appear here once allocations are approved.
            </p>
          </div>
        ) : (
          <>
            <ol className="relative space-y-0">
              {data.data.map((event, index) => {
                const config = EVENT_CONFIG[event.eventType];
                const Icon = config.icon;
                const isLast = index === data.data.length - 1;

                return (
                  <li key={event.id} className="relative flex gap-4 pb-6">
                    {!isLast ? (
                      <span
                        className="absolute left-[15px] top-8 h-[calc(100%-8px)] w-px bg-slate-200 dark:bg-slate-700"
                        aria-hidden
                      />
                    ) : null}
                    <div
                      className={cn(
                        'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900',
                        config.dot,
                      )}
                    >
                      <Icon className="h-4 w-4 text-white" />
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={config.tone}>{config.label}</Badge>
                        <time
                          className="text-xs text-slate-500"
                          dateTime={event.createdAt}
                        >
                          {new Date(event.createdAt).toLocaleString()}
                        </time>
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                        {formatEventDescription(event)}
                      </p>
                      {event.notes ? (
                        <p className="mt-1 text-xs text-slate-500">{event.notes}</p>
                      ) : null}
                      <Link
                        href={`/dashboard/properties/owners/${event.ownerId}`}
                        className="mt-1 inline-block text-xs text-brand-600 hover:underline"
                      >
                        View {event.ownerName}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ol>
            {data.meta.totalPages > 1 ? (
              <Pagination
                page={page}
                totalPages={data.meta.totalPages}
                total={data.meta.total}
                pageSize={limit}
                onPageChange={setPage}
              />
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}
