'use client';

import {
  HR_DEFAULT_WORK_DAY_END,
  HR_DEFAULT_WORK_DAY_START,
} from '@saas/constants';
import {
  useHasHrAddon,
  useHrAttendanceToday,
  useHrClockIn,
  useHrClockOut,
} from '@saas/hooks';
import { cn, showAlert } from '@saas/ui';
import { Check, Loader2, LogIn, LogOut } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

function formatClockTime(iso: string | null | undefined) {
  if (!iso) return null;
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}

export function TopbarAttendanceChip({
  translucent = false,
}: {
  translucent?: boolean;
}) {
  const { hasHr } = useHasHrAddon(true);
  const { data, isLoading, refetch } = useHrAttendanceToday(hasHr);
  const clockIn = useHrClockIn();
  const clockOut = useHrClockOut();
  const [tick, setTick] = useState(0);

  const isClockedIn = data?.isClockedIn ?? false;
  const sessionClockInAt = data?.currentSession?.clockInAt;

  useEffect(() => {
    if (!isClockedIn || !sessionClockInAt) return;
    const id = window.setInterval(() => setTick((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [isClockedIn, sessionClockInAt]);

  const sessionElapsedSeconds = useMemo(() => {
    if (!isClockedIn || !sessionClockInAt) return 0;
    return Math.max(
      0,
      Math.floor((Date.now() - new Date(sessionClockInAt).getTime()) / 1000),
    );
  }, [isClockedIn, sessionClockInAt, tick]);

  if (!hasHr) return null;

  const pillClass = cn(
    'flex h-9 max-w-full items-center gap-2 rounded-full border px-1.5 pl-2.5 shadow-sm backdrop-blur-xl',
    translucent
      ? 'border-white/50 bg-white/90 text-slate-900 dark:border-white/15 dark:bg-slate-950/80 dark:text-white'
      : 'border-white/50 bg-white/80 text-slate-900 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-100',
  );

  if (isLoading) {
    return (
      <div className={pillClass} aria-hidden>
        <span className="h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-600" />
        <span className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-700" />
      </div>
    );
  }

  if (!data?.linked) return null;

  const pending = clockIn.isPending || clockOut.isPending;
  const attendanceComplete =
    !data.canClockIn && !data.canClockOut && !isClockedIn;
  const workDayStart = data.settings?.workDayStart ?? HR_DEFAULT_WORK_DAY_START;
  const workDayEnd = data.settings?.workDayEnd ?? HR_DEFAULT_WORK_DAY_END;
  const clockedInAt = formatClockTime(sessionClockInAt);
  const clockedOutAt = formatClockTime(data.lastClockOutAt);

  async function handleClockIn() {
    try {
      await clockIn.mutateAsync();
      await refetch();
      showAlert({ type: 'success', message: 'Clocked in.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message: error instanceof Error ? error.message : 'Could not clock in',
      });
    }
  }

  async function handleClockOut() {
    try {
      await clockOut.mutateAsync();
      await refetch();
      showAlert({ type: 'success', message: 'Clocked out.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message: error instanceof Error ? error.message : 'Could not clock out',
      });
    }
  }

  if (attendanceComplete) {
    return (
      <div className={pillClass} title="Attendance complete for today">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
          <Check className="h-3.5 w-3.5" />
        </span>
        <span className="pr-2 text-sm font-medium">
          Out{clockedOutAt ? ` · ${clockedOutAt}` : ''}
        </span>
      </div>
    );
  }

  if (isClockedIn) {
    return (
      <div className={pillClass} aria-live="polite">
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
        </span>
        <span className="min-w-[4.75rem] font-mono text-sm font-semibold tabular-nums tracking-tight">
          {formatDuration(sessionElapsedSeconds)}
        </span>
        {clockedInAt ? (
          <span className="hidden text-xs text-slate-500 dark:text-slate-400 lg:inline">
            In {clockedInAt}
          </span>
        ) : null}
        <button
          type="button"
          disabled={!data.canClockOut || pending}
          onClick={() => void handleClockOut()}
          aria-label="Clock out"
          className="ml-0.5 inline-flex h-7 items-center gap-1 rounded-full bg-slate-900 px-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
        >
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5" />
          )}
          Out
        </button>
      </div>
    );
  }

  return (
    <div className={pillClass}>
      <span className="hidden pl-1 text-xs text-slate-500 dark:text-slate-400 lg:inline">
        {workDayStart}–{workDayEnd}
      </span>
      <button
        type="button"
        disabled={!data.canClockIn || pending}
        onClick={() => void handleClockIn()}
        aria-label="Clock in"
        className="ml-0.5 inline-flex h-7 items-center gap-1 rounded-full bg-brand-600 px-2.5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <LogIn className="h-3.5 w-3.5" />
        )}
        Clock in
      </button>
    </div>
  );
}
