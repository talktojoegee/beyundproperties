'use client';

import { ApiError } from '@saas/api-client';
import {
  HR_DEFAULT_WORK_DAY_END,
  HR_DEFAULT_WORK_DAY_START,
  HR_STANDARD_WORK_MINUTES,
} from '@saas/constants';
import {
  useHrAttendanceToday,
  useHrClockIn,
  useHrClockOut,
} from '@saas/hooks';
import { Button, Card, CardBody, showAlert } from '@saas/ui';
import { Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

function formatClockTime(iso: string | null | undefined) {
  if (!iso) return '--:--';
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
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

export function HrClockInCard() {
  const { data, isLoading, refetch } = useHrAttendanceToday(true);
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
      Math.floor(
        (Date.now() - new Date(sessionClockInAt).getTime()) / 1000,
      ),
    );
  }, [isClockedIn, sessionClockInAt, tick]);

  const todayWorkedSeconds = useMemo(() => {
    if (!data?.linked) return 0;
    if (!isClockedIn) return data.todayWorkedSeconds ?? 0;
    const base =
      (data.todayWorkedSeconds ?? 0) -
      (data.currentSession?.elapsedSeconds ?? 0);
    return base + sessionElapsedSeconds;
  }, [data, isClockedIn, sessionElapsedSeconds]);

  const standardWorkMinutes =
    data?.settings?.standardWorkMinutes ?? HR_STANDARD_WORK_MINUTES;
  const workDayStart =
    data?.settings?.workDayStart ?? HR_DEFAULT_WORK_DAY_START;
  const workDayEnd = data?.settings?.workDayEnd ?? HR_DEFAULT_WORK_DAY_END;

  const progressPercent = useMemo(() => {
    const target = standardWorkMinutes * 60;
    if (!target) return 0;
    return Math.min(100, Math.round((todayWorkedSeconds / target) * 100));
  }, [standardWorkMinutes, todayWorkedSeconds]);

  const centerTimer = isClockedIn
    ? sessionElapsedSeconds
    : todayWorkedSeconds;

  const clockInLabel = formatClockTime(data?.currentSession?.clockInAt);
  const clockOutLabel = isClockedIn
    ? '--:--'
    : formatClockTime(data?.lastClockOutAt);

  const pending = clockIn.isPending || clockOut.isPending;

  async function handleClockIn() {
    try {
      await clockIn.mutateAsync();
      await refetch();
      showAlert({ type: 'success', message: 'Clocked in successfully.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof ApiError ? error.message : 'Could not clock in',
      });
    }
  }

  async function handleClockOut() {
    try {
      await clockOut.mutateAsync();
      await refetch();
      showAlert({ type: 'success', message: 'Clocked out successfully.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof ApiError ? error.message : 'Could not clock out',
      });
    }
  }

  if (isLoading) {
    return (
      <Card className="overflow-hidden border-brand-200/80 shadow-sm dark:border-brand-900/40">
        <CardBody className="flex min-h-[220px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        </CardBody>
      </Card>
    );
  }

  if (!data?.linked) {
    return (
      <Card className="overflow-hidden border-brand-200/80 shadow-sm dark:border-brand-900/40">
        <CardBody className="space-y-3 p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Attendance
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {data?.message ??
              'Link your user account to an employee profile to use clock in/out.'}
          </p>
        </CardBody>
      </Card>
    );
  }

  const attendanceComplete =
    !data.canClockIn && !data.canClockOut && !isClockedIn;
  const canAct = (data.canClockIn || data.canClockOut) && !pending;

  return (
    <Card className="overflow-hidden border-brand-200/80 shadow-md dark:border-brand-900/40">
      <CardBody className="space-y-5 p-6">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Clock in
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {clockInLabel}
            </p>
          </div>

          <div className="text-center">
            <p
              className="font-mono text-2xl font-bold tracking-tight text-brand-600 dark:text-brand-400 sm:text-3xl"
              aria-live="polite"
            >
              {formatDuration(centerTimer)}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Clock out
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {clockOutLabel}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-2.5 overflow-hidden rounded-full bg-brand-100 dark:bg-brand-950/50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">
            {progressPercent}% of scheduled day ({workDayStart} – {workDayEnd})
          </p>
        </div>

        <Button
          type="button"
          size="lg"
          className="h-12 w-full rounded-2xl text-base font-semibold"
          disabled={!canAct}
          loading={pending}
          onClick={() =>
            void (isClockedIn ? handleClockOut() : handleClockIn())
          }
        >
          {isClockedIn
            ? 'Clock out'
            : attendanceComplete
              ? 'Completed for today'
              : 'Clock in'}
        </Button>

        {data.message ? (
          <p className="text-center text-sm text-slate-600 dark:text-slate-400">
            {data.message}
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}
