'use client';

import { useTimesheetPeriods } from '@saas/hooks';
import { Card, CardBody } from '@saas/ui';
import {
  formatMinutes,
  timesheetStatusLabel,
  timesheetStatusTone,
} from './timesheet-utils';

export function TimesheetTeamTable() {
  const periods = useTimesheetPeriods({ scope: 'all', pageSize: 50 });
  const items = periods.data?.items ?? [];

  return (
    <Card>
      <CardBody className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Team periods
          </h3>
          <p className="text-sm text-slate-500">
            Organization-wide weekly timesheet status for managers and HR.
          </p>
        </div>
        <div className="overflow-x-auto">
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
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="border-t border-slate-100 dark:border-white/10"
                >
                  <td className="px-2 py-3">
                    <div className="font-medium text-slate-900 dark:text-white">
                      {item.employeeName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.departmentName || 'No department'}
                    </div>
                  </td>
                  <td className="px-2 py-3">
                    {item.periodStart} → {item.periodEnd}
                  </td>
                  <td className="px-2 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${timesheetStatusTone(item.status)}`}
                    >
                      {timesheetStatusLabel(item.status)}
                    </span>
                  </td>
                  <td className="px-2 py-3">
                    {formatMinutes(item.totalWorkedMinutes)}
                  </td>
                  <td className="px-2 py-3">
                    {formatMinutes(item.totalOvertimeMinutes)}
                  </td>
                </tr>
              ))}
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-2 py-8 text-center text-slate-500"
                  >
                    No team periods yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  );
}
