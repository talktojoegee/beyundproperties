'use client';

import { ApiError } from '@saas/api-client';
import {
  useCreateTimesheetManualEntry,
  useHrAttendanceToday,
  useHrClockIn,
  useHrClockOut,
  useSubmitTimesheetPeriod,
  useTimesheetPeriod,
} from '@saas/hooks';
import { Button, Card, CardBody, Input, Textarea, showAlert } from '@saas/ui';
import { useState } from 'react';
import {
  formatClockRange,
  formatMinutes,
  timesheetStatusLabel,
  timesheetStatusTone,
} from './timesheet-utils';

export function TimesheetMyWeek() {
  const today = useHrAttendanceToday();
  const period = useTimesheetPeriod();
  const clockIn = useHrClockIn();
  const clockOut = useHrClockOut();
  const submit = useSubmitTimesheetPeriod();
  const createManual = useCreateTimesheetManualEntry();
  const [note, setNote] = useState('');
  const [manual, setManual] = useState({
    workDate: new Date().toISOString().slice(0, 10),
    startAt: '09:00',
    endAt: '17:00',
    breakMinutes: '60',
    note: '',
  });
  const [savingManual, setSavingManual] = useState(false);

  const detail = period.data;
  const todayData = today.data;

  async function handleSaveManual() {
    if (!manual.workDate || !manual.startAt || !manual.endAt) {
      showAlert({
        type: 'error',
        title: 'Missing fields',
        message: 'Choose a date, start time, and end time.',
      });
      return;
    }

    const startAt = new Date(`${manual.workDate}T${manual.startAt}:00`);
    const endAt = new Date(`${manual.workDate}T${manual.endAt}:00`);
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      showAlert({
        type: 'error',
        title: 'Invalid time',
        message: 'Check the date and time values and try again.',
      });
      return;
    }
    if (endAt.getTime() <= startAt.getTime()) {
      showAlert({
        type: 'error',
        title: 'Invalid range',
        message: 'End time must be after start time.',
      });
      return;
    }

    setSavingManual(true);
    try {
      await createManual.mutateAsync({
        workDate: manual.workDate,
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        breakMinutes: Number(manual.breakMinutes || 0),
        note: manual.note || null,
      });
      await Promise.all([period.refetch(), today.refetch()]);
      setManual((prev) => ({ ...prev, note: '' }));
      showAlert({
        type: 'success',
        title: 'Entry saved',
        message: 'Manual time entry was added to your timesheet.',
      });
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Could not save entry',
        message:
          error instanceof ApiError
            ? error.message
            : 'Something went wrong while saving the manual entry.',
      });
    } finally {
      setSavingManual(false);
    }
  }

  async function handleSubmitPeriod() {
    if (!detail) return;
    try {
      await submit.mutateAsync({
        periodId: detail.id,
        employeeNote: note || null,
      });
      await period.refetch();
      showAlert({
        type: 'success',
        title: 'Timesheet submitted',
        message: 'Your weekly timesheet was sent for approval.',
      });
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Submit failed',
        message:
          error instanceof ApiError
            ? error.message
            : 'Could not submit this timesheet.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Live clock
                </p>
                <h2 className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">
                  {todayData && 'linked' in todayData && todayData.linked
                    ? todayData.employeeName
                    : 'Clock in/out'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {todayData && 'message' in todayData
                    ? todayData.message
                    : 'Start and stop your work day.'}
                </p>
              </div>
              {todayData &&
              'todayWorkedSeconds' in todayData &&
              todayData.linked ? (
                <div className="rounded-2xl bg-slate-50 px-3 py-2 text-right dark:bg-white/5">
                  <p className="text-xs text-slate-500">Today</p>
                  <p className="text-lg font-semibold text-slate-900 dark:text-white">
                    {formatMinutes(
                      Math.floor(todayData.todayWorkedSeconds / 60),
                    )}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                onClick={async () => {
                  try {
                    await clockIn.mutateAsync();
                    await today.refetch();
                    showAlert({
                      type: 'success',
                      message: 'Clocked in successfully.',
                    });
                  } catch (error) {
                    showAlert({
                      type: 'error',
                      message:
                        error instanceof ApiError
                          ? error.message
                          : 'Could not clock in',
                    });
                  }
                }}
                disabled={
                  !todayData ||
                  !('canClockIn' in todayData) ||
                  !todayData.canClockIn ||
                  clockIn.isPending
                }
              >
                Clock in
              </Button>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    await clockOut.mutateAsync();
                    await today.refetch();
                    showAlert({
                      type: 'success',
                      message: 'Clocked out successfully.',
                    });
                  } catch (error) {
                    showAlert({
                      type: 'error',
                      message:
                        error instanceof ApiError
                          ? error.message
                          : 'Could not clock out',
                    });
                  }
                }}
                disabled={
                  !todayData ||
                  !('canClockOut' in todayData) ||
                  !todayData.canClockOut ||
                  clockOut.isPending
                }
              >
                Clock out
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  This week
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                  {detail
                    ? `${detail.periodStart} → ${detail.periodEnd}`
                    : 'Weekly timesheet'}
                </h2>
              </div>
              {detail ? (
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${timesheetStatusTone(detail.status)}`}
                >
                  {timesheetStatusLabel(detail.status)}
                </span>
              ) : null}
            </div>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <p className="text-slate-500">Worked</p>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {formatMinutes(detail?.totalWorkedMinutes ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Regular</p>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {formatMinutes(detail?.totalRegularMinutes ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Overtime</p>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {formatMinutes(detail?.totalOvertimeMinutes ?? 0)}
                </p>
              </div>
            </div>
            {detail?.canSubmit ? (
              <div className="space-y-2">
                <Textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Optional note for your manager"
                  rows={2}
                />
                <Button
                  onClick={handleSubmitPeriod}
                  disabled={!detail || submit.isPending}
                >
                  Submit for approval
                </Button>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                {detail?.reviewNote
                  ? `Reviewer note: ${detail.reviewNote}`
                  : 'This week is awaiting action or already closed.'}
              </p>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody className="space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Daily breakdown
            </h3>
            <p className="text-sm text-slate-500">
              Hours roll up from clock punches and approved manual adjustments.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-2 py-2 font-medium">Date</th>
                  <th className="px-2 py-2 font-medium">Worked</th>
                  <th className="px-2 py-2 font-medium">Regular</th>
                  <th className="px-2 py-2 font-medium">OT</th>
                  <th className="px-2 py-2 font-medium">Sessions</th>
                </tr>
              </thead>
              <tbody>
                {(detail?.days ?? []).map((day) => (
                  <tr
                    key={day.workDate}
                    className="border-t border-slate-100 dark:border-white/10"
                  >
                    <td className="px-2 py-3 font-medium text-slate-800 dark:text-slate-100">
                      {day.workDate}
                    </td>
                    <td className="px-2 py-3">
                      {formatMinutes(day.workedMinutes)}
                    </td>
                    <td className="px-2 py-3">
                      {formatMinutes(day.regularMinutes)}
                    </td>
                    <td className="px-2 py-3">
                      {formatMinutes(day.overtimeMinutes)}
                    </td>
                    <td className="px-2 py-3 text-slate-500">
                      {day.sessions.length
                        ? day.sessions
                            .map((session) =>
                              formatClockRange(
                                session.startAt,
                                session.endAt ?? null,
                              ),
                            )
                            .join(' · ')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      {detail?.canEdit && detail.settings.allowManualEntries ? (
        <Card>
          <CardBody className="space-y-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Add manual entry
              </h3>
              <p className="text-sm text-slate-500">
                Use for missed punches or approved offsite work.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-5">
              <Input
                type="date"
                value={manual.workDate}
                onChange={(event) =>
                  setManual((prev) => ({
                    ...prev,
                    workDate: event.target.value,
                  }))
                }
              />
              <Input
                type="time"
                value={manual.startAt}
                onChange={(event) =>
                  setManual((prev) => ({
                    ...prev,
                    startAt: event.target.value,
                  }))
                }
              />
              <Input
                type="time"
                value={manual.endAt}
                onChange={(event) =>
                  setManual((prev) => ({ ...prev, endAt: event.target.value }))
                }
              />
              <Input
                type="number"
                min={0}
                value={manual.breakMinutes}
                onChange={(event) =>
                  setManual((prev) => ({
                    ...prev,
                    breakMinutes: event.target.value,
                  }))
                }
                placeholder="Break mins"
              />
              <Button
                onClick={handleSaveManual}
                disabled={savingManual || createManual.isPending}
              >
                {savingManual || createManual.isPending
                  ? 'Saving…'
                  : 'Save entry'}
              </Button>
            </div>
            <Input
              value={manual.note}
              onChange={(event) =>
                setManual((prev) => ({ ...prev, note: event.target.value }))
              }
              placeholder="Optional note"
            />
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
