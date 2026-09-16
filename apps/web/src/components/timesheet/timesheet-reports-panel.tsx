'use client';

import { useTimesheetReport } from '@saas/hooks';
import { Card, CardBody, Input } from '@saas/ui';
import { useMemo, useState } from 'react';
import { formatMinutes } from './timesheet-utils';

function defaultRange() {
  const end = new Date();
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - 27);
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

export function TimesheetReportsPanel() {
  const initial = useMemo(() => defaultRange(), []);
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const report = useTimesheetReport({ from, to });

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              From
            </label>
            <Input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              To
            </label>
            <Input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          {
            label: 'Periods',
            value: String(report.data?.totals.periods ?? 0),
          },
          {
            label: 'Worked',
            value: formatMinutes(report.data?.totals.workedMinutes ?? 0),
          },
          {
            label: 'Regular',
            value: formatMinutes(report.data?.totals.regularMinutes ?? 0),
          },
          {
            label: 'Overtime',
            value: formatMinutes(report.data?.totals.overtimeMinutes ?? 0),
          },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardBody>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                {stat.label}
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
                {stat.value}
              </p>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardBody className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-2 py-2 font-medium">Employee</th>
                <th className="px-2 py-2 font-medium">Week</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Worked</th>
                <th className="px-2 py-2 font-medium">OT</th>
              </tr>
            </thead>
            <tbody>
              {(report.data?.rows ?? []).map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-slate-100 dark:border-white/10"
                >
                  <td className="px-2 py-3">{row.employeeName}</td>
                  <td className="px-2 py-3">
                    {row.periodStart} → {row.periodEnd}
                  </td>
                  <td className="px-2 py-3 capitalize">{row.status}</td>
                  <td className="px-2 py-3">
                    {formatMinutes(row.totalWorkedMinutes)}
                  </td>
                  <td className="px-2 py-3">
                    {formatMinutes(row.totalOvertimeMinutes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}
