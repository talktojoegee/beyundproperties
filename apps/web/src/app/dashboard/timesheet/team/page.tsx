'use client';

import { TimesheetAddonGate } from '../../../../components/timesheet/timesheet-addon-gate';
import { TimesheetTeamTable } from '../../../../components/timesheet/timesheet-team-table';

export default function TimesheetTeamPage() {
  return (
    <TimesheetAddonGate
      title="Team periods"
      description="Track weekly timesheet progress across the organization."
    >
      <TimesheetTeamTable />
    </TimesheetAddonGate>
  );
}
