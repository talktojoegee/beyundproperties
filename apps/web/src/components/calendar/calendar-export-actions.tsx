'use client';

import { Button } from '@saas/ui';
import { CalendarPlus } from 'lucide-react';
import {
  canExportCalendarEvent,
  downloadAppleCalendarEvent,
  openGoogleCalendarEvent,
  type CalendarExportEvent,
} from '../../lib/calendar-export';

export function CalendarExportActions({
  event,
  disabled = false,
}: {
  event: Partial<CalendarExportEvent>;
  disabled?: boolean;
}) {
  const ready = canExportCalendarEvent(event);

  function handleGoogle() {
    if (!ready) return;
    openGoogleCalendarEvent(event);
  }

  function handleApple() {
    if (!ready) return;
    downloadAppleCalendarEvent(event);
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
            <CalendarPlus className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden />
            Add to external calendar
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Open in Google Calendar or download an Apple Calendar file (.ics) using the details above.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || !ready}
            onClick={handleGoogle}
          >
            Google Calendar
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || !ready}
            onClick={handleApple}
          >
            Apple Calendar
          </Button>
        </div>
      </div>
      {!ready ? (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Enter a title and valid start/end times to enable export.
        </p>
      ) : null}
    </div>
  );
}
