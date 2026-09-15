'use client';

import {
  useLockTimesheetPeriod,
  useReopenTimesheetPeriod,
  useReviewTimesheetPeriod,
  useTimesheetPeriods,
} from '@saas/hooks';
import { Button, Card, CardBody, Textarea } from '@saas/ui';
import { useState } from 'react';
import {
  formatMinutes,
  timesheetStatusLabel,
  timesheetStatusTone,
} from './timesheet-utils';

export function TimesheetApprovalsPanel({
  scope = 'team',
}: {
  scope?: 'team' | 'all';
}) {
  const periods = useTimesheetPeriods({
    scope,
    status: 'submitted',
    pageSize: 50,
  });
  const review = useReviewTimesheetPeriod();
  const lock = useLockTimesheetPeriod();
  const reopen = useReopenTimesheetPeriod();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const items = periods.data?.items ?? [];

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">
              No timesheets waiting for approval.
            </p>
          </CardBody>
        </Card>
      ) : (
        items.map((item) => (
          <Card key={item.id}>
            <CardBody className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {item.employeeName}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {item.periodStart} → {item.periodEnd}
                    {item.departmentName ? ` · ${item.departmentName}` : ''}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${timesheetStatusTone(item.status)}`}
                >
                  {timesheetStatusLabel(item.status)}
                </span>
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <span>Worked {formatMinutes(item.totalWorkedMinutes)}</span>
                <span>Regular {formatMinutes(item.totalRegularMinutes)}</span>
                <span>OT {formatMinutes(item.totalOvertimeMinutes)}</span>
              </div>
              <Textarea
                rows={2}
                placeholder="Optional review note"
                value={notes[item.id] ?? ''}
                onChange={(event) =>
                  setNotes((prev) => ({
                    ...prev,
                    [item.id]: event.target.value,
                  }))
                }
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() =>
                    review.mutate({
                      periodId: item.id,
                      decision: 'approved',
                      reviewNote: notes[item.id] || null,
                    })
                  }
                  disabled={review.isPending}
                >
                  Approve
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    review.mutate({
                      periodId: item.id,
                      decision: 'rejected',
                      reviewNote: notes[item.id] || null,
                    })
                  }
                  disabled={review.isPending}
                >
                  Request changes
                </Button>
                <Button
                  variant="outline"
                  onClick={() => lock.mutate(item.id)}
                  disabled={lock.isPending || item.status !== 'approved'}
                >
                  Lock
                </Button>
                <Button
                  variant="outline"
                  onClick={() => reopen.mutate(item.id)}
                  disabled={reopen.isPending}
                >
                  Reopen
                </Button>
              </div>
            </CardBody>
          </Card>
        ))
      )}
    </div>
  );
}
