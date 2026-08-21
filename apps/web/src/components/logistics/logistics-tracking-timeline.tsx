'use client';

import { getLogisticsStatusLabel } from '@saas/constants';

type TimelineEvent = {
  id: string;
  newStatus: string;
  previousStatus?: string | null;
  location?: string | null;
  notes?: string | null;
  reason?: string | null;
  actorLabel?: string | null;
  createdAt: string;
};

const STATUS_STYLE: Record<
  string,
  { dot: string; ring: string; badge: string; line: string }
> = {
  created: {
    dot: 'bg-sky-500',
    ring: 'ring-sky-200 dark:ring-sky-900',
    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
    line: 'border-sky-200 dark:border-sky-900',
  },
  awaiting_pickup: {
    dot: 'bg-amber-500',
    ring: 'ring-amber-200 dark:ring-amber-900',
    badge: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
    line: 'border-amber-200 dark:border-amber-900',
  },
  rider_assigned: {
    dot: 'bg-violet-500',
    ring: 'ring-violet-200 dark:ring-violet-900',
    badge:
      'bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200',
    line: 'border-violet-200 dark:border-violet-900',
  },
  pickup_in_progress: {
    dot: 'bg-orange-500',
    ring: 'ring-orange-200 dark:ring-orange-900',
    badge:
      'bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200',
    line: 'border-orange-200 dark:border-orange-900',
  },
  picked_up: {
    dot: 'bg-indigo-500',
    ring: 'ring-indigo-200 dark:ring-indigo-900',
    badge:
      'bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200',
    line: 'border-indigo-200 dark:border-indigo-900',
  },
  at_origin_hub: {
    dot: 'bg-cyan-500',
    ring: 'ring-cyan-200 dark:ring-cyan-900',
    badge: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-200',
    line: 'border-cyan-200 dark:border-cyan-900',
  },
  in_transit: {
    dot: 'bg-blue-500',
    ring: 'ring-blue-200 dark:ring-blue-900',
    badge: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
    line: 'border-blue-200 dark:border-blue-900',
  },
  at_destination_hub: {
    dot: 'bg-teal-500',
    ring: 'ring-teal-200 dark:ring-teal-900',
    badge: 'bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200',
    line: 'border-teal-200 dark:border-teal-900',
  },
  out_for_delivery: {
    dot: 'bg-fuchsia-500',
    ring: 'ring-fuchsia-200 dark:ring-fuchsia-900',
    badge:
      'bg-fuchsia-100 text-fuchsia-900 dark:bg-fuchsia-950 dark:text-fuchsia-200',
    line: 'border-fuchsia-200 dark:border-fuchsia-900',
  },
  delivered: {
    dot: 'bg-emerald-500',
    ring: 'ring-emerald-200 dark:ring-emerald-900',
    badge:
      'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
    line: 'border-emerald-200 dark:border-emerald-900',
  },
  delivery_failed: {
    dot: 'bg-rose-500',
    ring: 'ring-rose-200 dark:ring-rose-900',
    badge: 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
    line: 'border-rose-200 dark:border-rose-900',
  },
  delivery_attempted: {
    dot: 'bg-rose-400',
    ring: 'ring-rose-200 dark:ring-rose-900',
    badge: 'bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
    line: 'border-rose-200 dark:border-rose-900',
  },
  returned: {
    dot: 'bg-slate-500',
    ring: 'ring-slate-200 dark:ring-slate-700',
    badge: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    line: 'border-slate-200 dark:border-slate-700',
  },
  cancelled: {
    dot: 'bg-slate-400',
    ring: 'ring-slate-200 dark:ring-slate-700',
    badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    line: 'border-slate-200 dark:border-slate-700',
  },
};

const DEFAULT_STYLE = {
  dot: 'bg-brand-500',
  ring: 'ring-brand-200 dark:ring-brand-900',
  badge: 'bg-brand-50 text-brand-800 dark:bg-brand-950 dark:text-brand-200',
  line: 'border-brand-200 dark:border-brand-900',
};

function styleFor(status: string) {
  return STATUS_STYLE[status] ?? DEFAULT_STYLE;
}

export function LogisticsTrackingTimeline({
  events,
}: {
  events: TimelineEvent[];
}) {
  if (!events.length) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700">
        No tracking events yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-0">
      {events.map((event, index) => {
        const style = styleFor(event.newStatus);
        const isLast = index === events.length - 1;
        return (
          <li key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
            <div className="relative z-10 flex w-8 shrink-0 flex-col items-center">
              <span
                className={`mt-1 flex h-8 w-8 items-center justify-center rounded-full ring-4 ${style.dot} ${style.ring} shadow-sm`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-white" />
              </span>
              {!isLast ? (
                <span
                  className={`mt-1 w-0.5 flex-1 rounded-full bg-gradient-to-b ${style.dot} opacity-40`}
                  aria-hidden
                />
              ) : null}
            </div>
            <div
              className={`min-w-0 flex-1 rounded-2xl border border-slate-100 bg-gradient-to-br from-white via-white to-slate-50 p-3.5 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 ${
                isLast
                  ? 'ring-1 ring-emerald-200/70 dark:ring-emerald-900/50'
                  : ''
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
                >
                  {getLogisticsStatusLabel(event.newStatus)}
                </span>
                {event.previousStatus ? (
                  <span className="text-xs text-slate-400">
                    from {getLogisticsStatusLabel(event.previousStatus)}
                  </span>
                ) : null}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {new Date(event.createdAt).toLocaleString()}
                {event.location ? ` · ${event.location}` : ''}
                {event.actorLabel ? ` · ${event.actorLabel}` : ''}
              </p>
              {event.reason ? (
                <p className="mt-2 text-sm text-rose-700 dark:text-rose-300">
                  Reason: {event.reason}
                </p>
              ) : null}
              {event.notes ? (
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                  {event.notes}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
