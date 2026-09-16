'use client';

import { useTimesheetSettings, useUpdateTimesheetSettings } from '@saas/hooks';
import { Button, Card, CardBody, Input } from '@saas/ui';
import { useEffect, useState } from 'react';

export function TimesheetSettingsPanel() {
  const settings = useTimesheetSettings();
  const update = useUpdateTimesheetSettings();
  const [form, setForm] = useState({
    weekStartsOn: 1,
    standardDailyMinutes: 480,
    overtimeDailyMinutes: 480,
    overtimeWeeklyMinutes: 2400,
    overtimeMultiplier: 1.5,
    requireManagerApproval: true,
    allowManualEntries: true,
    timezone: 'Africa/Lagos',
  });

  useEffect(() => {
    if (!settings.data) return;
    setForm({
      weekStartsOn: settings.data.weekStartsOn,
      standardDailyMinutes: settings.data.standardDailyMinutes,
      overtimeDailyMinutes: settings.data.overtimeDailyMinutes,
      overtimeWeeklyMinutes: settings.data.overtimeWeeklyMinutes,
      overtimeMultiplier: settings.data.overtimeMultiplier,
      requireManagerApproval: settings.data.requireManagerApproval,
      allowManualEntries: settings.data.allowManualEntries,
      timezone: settings.data.timezone,
    });
  }, [settings.data]);

  return (
    <Card>
      <CardBody className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Timesheet policy
          </h3>
          <p className="text-sm text-slate-500">
            Configure the work week, overtime thresholds, and approval rules.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="text-slate-500">Week starts on</span>
            <select
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-slate-900"
              value={form.weekStartsOn}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  weekStartsOn: Number(event.target.value),
                }))
              }
            >
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
              <option value={6}>Saturday</option>
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-500">Timezone</span>
            <Input
              value={form.timezone}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, timezone: event.target.value }))
              }
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-500">Standard day (minutes)</span>
            <Input
              type="number"
              value={form.standardDailyMinutes}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  standardDailyMinutes: Number(event.target.value),
                }))
              }
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-500">Daily OT after (minutes)</span>
            <Input
              type="number"
              value={form.overtimeDailyMinutes}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  overtimeDailyMinutes: Number(event.target.value),
                }))
              }
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-500">Weekly OT after (minutes)</span>
            <Input
              type="number"
              value={form.overtimeWeeklyMinutes}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  overtimeWeeklyMinutes: Number(event.target.value),
                }))
              }
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-500">OT pay multiplier</span>
            <Input
              type="number"
              step="0.1"
              value={form.overtimeMultiplier}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  overtimeMultiplier: Number(event.target.value),
                }))
              }
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.requireManagerApproval}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  requireManagerApproval: event.target.checked,
                }))
              }
            />
            Require manager approval
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.allowManualEntries}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  allowManualEntries: event.target.checked,
                }))
              }
            />
            Allow manual entries
          </label>
        </div>

        <Button onClick={() => update.mutate(form)} disabled={update.isPending}>
          Save settings
        </Button>
      </CardBody>
    </Card>
  );
}
