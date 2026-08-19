'use client';

import { ApiError } from '@saas/api-client';
import {
  HR_ATTENDANCE_TIMEZONE_OPTIONS,
  HR_DEFAULT_ATTENDANCE_TIMEZONE,
  HR_DEFAULT_WORK_DAY_END,
  HR_DEFAULT_WORK_DAY_START,
} from '@saas/constants';
import {
  useHrAttendanceSettings,
  useUpdateHrAttendanceSettings,
} from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Input,
  Label,
  SearchableSelect,
  showAlert,
} from '@saas/ui';
import { useEffect, useMemo, useState } from 'react';

const selectClass =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900';

function formatScheduledLabel(workDayStart: string, workDayEnd: string) {
  const [sh, sm] = workDayStart.split(':').map(Number);
  const [eh, em] = workDayEnd.split(':').map(Number);
  const minutes = eh * 60 + em - (sh * 60 + sm);
  if (minutes <= 0) return '—';
  const hours = minutes / 60;
  const rounded =
    Number.isInteger(hours) ? String(hours) : hours.toFixed(1).replace(/\.0$/, '');
  return `${rounded}h (${workDayStart} – ${workDayEnd})`;
}

export function HrAttendanceSettingsPanel() {
  const { data: settings, isLoading } = useHrAttendanceSettings(true);
  const updateSettings = useUpdateHrAttendanceSettings();
  const [workDayStart, setWorkDayStart] = useState(HR_DEFAULT_WORK_DAY_START);
  const [workDayEnd, setWorkDayEnd] = useState(HR_DEFAULT_WORK_DAY_END);
  const [timezone, setTimezone] = useState(HR_DEFAULT_ATTENDANCE_TIMEZONE);
  const [allowRemoteAttendance, setAllowRemoteAttendance] = useState(true);
  const [enforceWorkHours, setEnforceWorkHours] = useState(false);
  const [allowedIpText, setAllowedIpText] = useState('');

  useEffect(() => {
    if (!settings) return;
    setWorkDayStart(settings.workDayStart);
    setWorkDayEnd(settings.workDayEnd);
    setTimezone(settings.timezone);
    setAllowRemoteAttendance(settings.allowRemoteAttendance);
    setEnforceWorkHours(settings.enforceWorkHours);
    setAllowedIpText(settings.allowedIpAddresses.join('\n'));
  }, [settings]);

  const scheduledHours = useMemo(
    () => formatScheduledLabel(workDayStart, workDayEnd),
    [workDayStart, workDayEnd],
  );

  async function handleSave() {
    const allowedIpAddresses = allowedIpText
      .split(/[\n,]/)
      .map((value) => value.trim())
      .filter(Boolean);

    try {
      await updateSettings.mutateAsync({
        workDayStart,
        workDayEnd,
        timezone,
        allowRemoteAttendance,
        enforceWorkHours,
        allowedIpAddresses,
      });
      showAlert({ type: 'success', message: 'Attendance settings saved.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof ApiError
            ? error.message
            : 'Could not save attendance settings',
      });
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Work day"
          description="Progress on the dashboard clock-in card is measured against this schedule."
        />
        <CardBody className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="workDayStart">Opening time</Label>
            <Input
              id="workDayStart"
              type="time"
              value={workDayStart}
              onChange={(event) => setWorkDayStart(event.target.value)}
              className="mt-1"
              disabled={isLoading}
            />
          </div>
          <div>
            <Label htmlFor="workDayEnd">Closing time</Label>
            <Input
              id="workDayEnd"
              type="time"
              value={workDayEnd}
              onChange={(event) => setWorkDayEnd(event.target.value)}
              className="mt-1"
              disabled={isLoading}
            />
          </div>
          <div className="md:col-span-2">
            <Label>Timezone</Label>
            <SearchableSelect
              value={timezone}
              onChange={setTimezone}
              options={HR_ATTENDANCE_TIMEZONE_OPTIONS.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
              className="mt-1"
            />
          </div>
          <div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
            Scheduled work day: <strong>{scheduledHours}</strong>. The
            attendance progress bar uses this duration (not a fixed 8 hours).
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Location policy"
          description="Control whether employees can clock in from any network or only approved office IPs."
        />
        <CardBody className="space-y-4">
          <label className="flex items-start gap-3">
            <Checkbox
              checked={allowRemoteAttendance}
              onChange={(event) =>
                setAllowRemoteAttendance(event.target.checked)
              }
            />
            <span>
              <span className="block font-medium text-slate-900 dark:text-slate-100">
                Allow attendance from anywhere
              </span>
              <span className="mt-1 block text-sm text-slate-500">
                When enabled, IP restrictions are not applied.
              </span>
            </span>
          </label>

          {!allowRemoteAttendance ? (
            <div>
              <Label htmlFor="allowedIps">Allowed IP addresses / CIDR ranges</Label>
              <textarea
                id="allowedIps"
                value={allowedIpText}
                onChange={(event) => setAllowedIpText(event.target.value)}
                rows={5}
                placeholder={`192.168.1.10\n192.168.1.0/24`}
                className={`${selectClass} font-mono`}
              />
              <p className="mt-2 text-xs text-slate-500">
                One entry per line or comma-separated. Use CIDR notation for
                office subnets (e.g. 192.168.0.0/24).
              </p>
            </div>
          ) : null}

          <label className="flex items-start gap-3">
            <Checkbox
              checked={enforceWorkHours}
              onChange={(event) => setEnforceWorkHours(event.target.checked)}
            />
            <span>
              <span className="block font-medium text-slate-900 dark:text-slate-100">
                Restrict clock-in to office hours only
              </span>
              <span className="mt-1 block text-sm text-slate-500">
                Employees cannot clock in outside opening and closing times
                (timezone above).
              </span>
            </span>
          </label>
        </CardBody>
      </Card>

      <div className="flex justify-end">
        <Button
          type="button"
          loading={updateSettings.isPending}
          disabled={isLoading}
          onClick={() => void handleSave()}
        >
          Save settings
        </Button>
      </div>
    </div>
  );
}
