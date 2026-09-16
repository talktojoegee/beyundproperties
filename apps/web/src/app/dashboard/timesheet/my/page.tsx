'use client';

import { TimesheetAddonGate } from '../../../../components/timesheet/timesheet-addon-gate';
import { TimesheetMyWeek } from '../../../../components/timesheet/timesheet-my-week';

export default function TimesheetMyPage() {
  return (
    <TimesheetAddonGate
      title="My timesheet"
      description="Clock your day, review the week, and submit for manager approval."
    >
      <TimesheetMyWeek />
    </TimesheetAddonGate>
  );
}
